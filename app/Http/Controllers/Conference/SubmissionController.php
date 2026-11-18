<?php

namespace App\Http\Controllers\Conference;

use App\Enums\SubmissionStatus;
use App\Http\Controllers\Controller;
use App\Models\Submission;
use App\Models\Topic;
use App\Notifications\SubmissionReceived;
use App\Support\ConferencePresenter;
use App\Support\SubmissionPresenter;
use App\Tenancy\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * The author's side, on the conference site and in its language: submit a
 * paper, follow it, withdraw it, upload the final version.
 *
 * Papers are always looked up through the current conference and the
 * current user, so another author's paper is a 404.
 */
class SubmissionController extends Controller
{
    /** Largest PDF accepted, in kilobytes. */
    public const MAX_PDF_KB = 10240;

    public function __construct(private Tenant $tenant) {}

    public function create(Request $request): Response
    {
        $conference = $this->tenant->conference();
        $user = $request->user();

        return Inertia::render('conference/submit', [
            'open' => $conference->acceptsSubmissions(),
            'deadline' => $conference->submission_deadline->toDateString(),
            'topics' => ConferencePresenter::topics($conference),
            'author' => ['name' => $user->name, 'email' => $user->email],
            'maxFileKb' => self::MAX_PDF_KB,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $conference = $this->tenant->conference();

        if (! $conference->acceptsSubmissions()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('submissions.flash.closed')]);

            return redirect($conference->path().'/submit');
        }

        $data = $request->validate([
            'topic_id' => ['required', 'integer', Rule::exists(Topic::class, 'id')->where('conference_id', $conference->id)],
            'title' => ['required', 'string', 'max:250'],
            'abstract' => ['required', 'string', 'min:100', 'max:3000'],
            'keywords' => ['nullable', 'string', 'max:255'],
            'authors' => ['required', 'array', 'min:1', 'max:12'],
            'authors.*.name' => ['required', 'string', 'max:160'],
            'authors.*.email' => ['required', 'email', 'max:160', 'distinct:ignore_case'],
            'authors.*.affiliation' => ['nullable', 'string', 'max:200'],
            'paper' => ['required', 'file', 'mimes:pdf', 'max:'.self::MAX_PDF_KB],
        ]);

        $path = $request->file('paper')->store("submissions/{$conference->id}", 'local');

        try {
            $submission = DB::transaction(function () use ($conference, $data, $path, $request) {
                // Numbers are per conference and never reused.
                $number = (int) $conference->submissions()->lockForUpdate()->max('number') + 1;

                $submission = $conference->submissions()->create([
                    'user_id' => $request->user()->id,
                    'topic_id' => $data['topic_id'],
                    'number' => $number,
                    'title' => $data['title'],
                    'abstract' => $data['abstract'],
                    'keywords' => $data['keywords'] ?? null,
                    'authors' => collect($data['authors'])->map(fn (array $author) => [
                        'name' => $author['name'],
                        'email' => $author['email'],
                        'affiliation' => $author['affiliation'] ?? null,
                    ])->values()->all(),
                    'status' => SubmissionStatus::Submitted,
                    'locale' => app()->getLocale(),
                    'file_path' => $path,
                ]);

                $request->user()->notify(new SubmissionReceived($submission));

                return $submission;
            });
        } catch (Throwable $exception) {
            Storage::disk('local')->delete($path);

            throw $exception;
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('submissions.flash.received')]);

        return redirect($conference->path().'/submissions/'.$submission->id);
    }

    public function index(Request $request): Response
    {
        $submissions = $this->tenant->conference()->submissions()
            ->where('user_id', $request->user()->id)
            ->with('topic')
            ->latest('id')
            ->get();

        return Inertia::render('conference/submissions', [
            'submissions' => $submissions->map(fn (Submission $submission) => [
                'id' => $submission->id,
                'number' => $submission->number,
                'title' => $submission->title,
                'topic' => $submission->topic?->translate('name'),
                'status' => $submission->status->value,
                'submittedAt' => $submission->created_at?->toIso8601String(),
            ]),
            'open' => $this->tenant->conference()->acceptsSubmissions(),
        ]);
    }

    public function show(Request $request, string $submission): Response
    {
        $conference = $this->tenant->conference();
        $paper = $this->find($request, $submission);

        return Inertia::render('conference/submission', [
            'submission' => SubmissionPresenter::forAuthor($paper),
            'keyDates' => ConferencePresenter::keyDates($conference),
            'canWithdraw' => $request->user()->can('withdraw', $paper),
            'canUploadFinal' => $request->user()->can('uploadFinal', $paper),
            'maxFileKb' => self::MAX_PDF_KB,
        ]);
    }

    public function withdraw(Request $request, string $submission): RedirectResponse
    {
        $paper = $this->find($request, $submission);
        Gate::authorize('withdraw', $paper);

        $paper->moveTo(SubmissionStatus::Withdrawn);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('submissions.flash.withdrawn')]);

        return redirect($this->tenant->conference()->path().'/submissions/'.$paper->id);
    }

    public function uploadFinal(Request $request, string $submission): RedirectResponse
    {
        $paper = $this->find($request, $submission);
        Gate::authorize('uploadFinal', $paper);

        $request->validate([
            'paper' => ['required', 'file', 'mimes:pdf', 'max:'.self::MAX_PDF_KB],
        ]);

        $previous = $paper->final_file_path;
        $paper->update([
            'final_file_path' => $request->file('paper')->store("submissions/{$paper->conference_id}/final", 'local'),
            'final_submitted_at' => now(),
        ]);

        if ($previous) {
            Storage::disk('local')->delete($previous);
        }

        Inertia::flash('toast', ['type' => 'success', 'message' => __('submissions.flash.final_uploaded')]);

        return redirect($this->tenant->conference()->path().'/submissions/'.$paper->id);
    }

    /** The current user's paper in the current conference, or a 404. */
    private function find(Request $request, string $id): Submission
    {
        $submission = $this->tenant->conference()->submissions()
            ->where('user_id', $request->user()->id)
            ->with(['topic', 'reviews'])
            ->findOrFail((int) $id);

        $submission->setRelation('conference', $this->tenant->conference());

        return $submission;
    }
}
