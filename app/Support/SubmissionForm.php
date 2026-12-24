<?php

namespace App\Support;

use App\Enums\PresentationType;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\SpecialSession;
use App\Models\Submission;
use App\Models\Topic;
use App\Models\User;
use App\Notifications\SubmissionReceived;
use App\Rules\PageLimit;
use App\Support\Pdf\PdfPages;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Throwable;

/**
 * Checks and saves a paper, whether its author or an organiser sends it, and
 * whether it is new or being corrected, so the rules are written once.
 */
class SubmissionForm
{
    public const MAX_PDF_KB = 10 * 1024;

    public const MAX_ANNEXES = 5;

    /** Nothing executable, and no archive that could hide something. */
    public const ANNEX_TYPES = ['pdf', 'csv', 'xlsx', 'txt', 'png', 'jpg', 'jpeg'];

    /** @return list<mixed> */
    public static function pdfRules(Conference $conference, bool $required = true): array
    {
        return [$required ? 'required' : 'nullable', 'file', 'mimes:pdf', 'max:'.self::MAX_PDF_KB, new PageLimit($conference)];
    }

    /** @return array<string, mixed> */
    public static function validate(
        Request $request,
        Conference $conference,
        ?User $author,
        ?Submission $existing = null,
        bool $byOrganiser = false,
    ): array {
        $annexTypes = implode(',', self::ANNEX_TYPES);

        $validator = Validator::make($request->all(), [
            'topic_id' => ['required', 'integer', Rule::exists(Topic::class, 'id')->where('conference_id', $conference->id)],
            'special_session_id' => ['nullable', 'integer', Rule::exists(SpecialSession::class, 'id')->where('conference_id', $conference->id)],
            'presentation' => ['nullable', Rule::enum(PresentationType::class)],
            'title' => ['required', 'string', 'max:250'],
            'abstract' => ['required', 'string', 'min:100', 'max:3000'],
            'keywords' => ['nullable', 'string', 'max:255'],
            'authors' => ['required', 'array', 'min:1', 'max:12'],
            'authors.*.name' => ['required', 'string', 'max:160'],
            'authors.*.email' => ['required', 'email', 'max:160', 'distinct:ignore_case'],
            'authors.*.affiliation' => ['nullable', 'string', 'max:200'],
            'corresponding' => ['nullable', 'integer', 'min:0'],
            'originality' => $byOrganiser || $existing ? ['nullable'] : ['accepted'],
            // With an abstract deadline the PDF may follow later.
            'paper' => self::pdfRules($conference, required: ! $existing && $conference->abstract_deadline === null),
            'annexes' => ['nullable', 'array'],
            'annexes.*' => ['file', 'mimes:'.$annexTypes, 'extensions:'.$annexTypes, 'max:'.self::MAX_PDF_KB],
            'remove_annexes' => ['nullable', 'array'],
            'remove_annexes.*' => ['integer'],
        ]);

        $validator->after(function ($validator) use ($request, $conference, $author, $existing) {
            $keywords = count(self::keywords($request->input('keywords')));

            if ($keywords < 3 || $keywords > 5) {
                $validator->errors()->add('keywords', __('submissions.rules.keywords'));
            }

            if ((int) $request->input('corresponding', 0) >= max(1, count((array) $request->input('authors')))) {
                $validator->errors()->add('corresponding', __('submissions.rules.corresponding'));
            }

            $kept = $existing
                ? $existing->annexes()->whereNotIn('id', array_map('intval', (array) $request->input('remove_annexes', [])))->count()
                : 0;

            if ($kept + count((array) $request->file('annexes', [])) > self::MAX_ANNEXES) {
                $validator->errors()->add('annexes', __('submissions.rules.annexes', ['max' => self::MAX_ANNEXES]));
            }

            $twin = $author ? self::twin($conference, $author, (string) $request->input('title'), $existing) : null;

            if ($twin) {
                $validator->errors()->add('title', __('submissions.rules.duplicate', ['number' => $twin->number]));
            }
        });

        return $validator->validate();
    }

    /** A paper the same person already has in this conference under the same title. */
    private static function twin(Conference $conference, User $author, string $title, ?Submission $except): ?Submission
    {
        $wanted = self::titleKey($title);

        if ($wanted === '') {
            return null;
        }

        return $conference->submissions()
            ->where('user_id', $author->id)
            ->whereNotIn('status', [SubmissionStatus::Withdrawn, SubmissionStatus::Rejected])
            ->when($except, fn ($query) => $query->whereKeyNot($except->id))
            ->get(['id', 'number', 'title'])
            ->first(fn (Submission $submission) => self::titleKey($submission->title) === $wanted);
    }

    /** Title without case, accents, spaces or punctuation, to spot copies. */
    public static function titleKey(string $title): string
    {
        $key = Str::slug($title, '');

        // Str::slug() empties titles in scripts it cannot transliterate.
        return $key !== '' ? $key : Str::lower(Str::squish($title));
    }

    /** @return list<string> */
    public static function keywords(mixed $text): array
    {
        return is_string($text)
            ? array_values(array_filter(array_map('trim', preg_split('/[,;،]/u', $text) ?: []), fn ($word) => $word !== ''))
            : [];
    }

    /** @param array<string, mixed> $data Validated by validate(). */
    public static function create(Conference $conference, User $author, array $data, string $locale): Submission
    {
        $stored = [];

        try {
            return DB::transaction(function () use ($conference, $author, $data, $locale, &$stored) {
                $submission = $conference->submissions()->make([
                    ...self::attributes($data),
                    'user_id' => $author->id,
                    // Numbers are per conference and never reused.
                    'number' => (int) $conference->submissions()->lockForUpdate()->max('number') + 1,
                    'status' => SubmissionStatus::Submitted,
                    'locale' => $locale,
                    'originality_accepted_at' => empty($data['originality']) ? null : now(),
                ]);

                self::storeFiles($conference, $submission, $data, $stored);
                $author->notify(new SubmissionReceived($submission));

                return $submission;
            });
        } catch (Throwable $exception) {
            Storage::disk('local')->delete($stored);

            throw $exception;
        }
    }

    /** @param array<string, mixed> $data Validated by validate(). */
    public static function update(Conference $conference, Submission $submission, array $data): void
    {
        $stored = [];
        $previous = $submission->file_path;
        $removed = $submission->annexes()->whereKey($data['remove_annexes'] ?? [])->get();

        try {
            DB::transaction(function () use ($conference, $submission, $data, $removed, &$stored) {
                $submission->fill(self::attributes($data));
                $removed->each->delete();
                self::storeFiles($conference, $submission, $data, $stored);
            });
        } catch (Throwable $exception) {
            Storage::disk('local')->delete($stored);

            throw $exception;
        }

        // Old files go only once the new state is safely saved.
        $obsolete = $removed->pluck('path')->all();

        if ($previous !== null && $previous !== $submission->file_path) {
            $obsolete[] = $previous;
        }

        Storage::disk('local')->delete($obsolete);
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  list<string>  $stored  Paths written so far, for cleaning up after a failure.
     */
    private static function storeFiles(Conference $conference, Submission $submission, array $data, array &$stored): void
    {
        $directory = "submissions/{$conference->id}";

        if (($data['paper'] ?? null) instanceof UploadedFile) {
            $submission->pages = PdfPages::count($data['paper']->getRealPath());
            $stored[] = $submission->file_path = PrivateFile::store($data['paper'], $directory);
        }

        $submission->save();

        foreach ($data['annexes'] ?? [] as $file) {
            $stored[] = $path = PrivateFile::store($file, $directory.'/annexes');
            $submission->annexes()->create([
                'name' => Str::limit($file->getClientOriginalName(), 240, ''),
                'path' => $path,
                'size' => $file->getSize(),
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private static function attributes(array $data): array
    {
        $corresponding = (int) ($data['corresponding'] ?? 0);
        $authors = [];

        foreach (array_values($data['authors']) as $index => $author) {
            $authors[] = [
                'name' => $author['name'],
                'email' => $author['email'],
                'affiliation' => $author['affiliation'] ?? null,
                'corresponding' => $index === $corresponding,
            ];
        }

        return [
            'topic_id' => $data['topic_id'],
            'special_session_id' => $data['special_session_id'] ?? null,
            'presentation' => $data['presentation'] ?? null,
            'title' => $data['title'],
            'abstract' => $data['abstract'],
            'keywords' => implode(', ', self::keywords($data['keywords'] ?? null)) ?: null,
            'authors' => $authors,
        ];
    }
}
