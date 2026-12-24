<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\SubmissionStatus;
use App\Http\Controllers\Conference\SubmissionController;
use App\Models\Conference;
use App\Models\Registration;
use App\Models\SpecialSession;
use App\Models\Submission;
use App\Models\Topic;
use App\Models\User;
use App\Support\ReviewerMatcher;
use App\Support\Spreadsheet;
use App\Support\SubmissionForm;
use App\Support\SubmissionPresenter;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * The organisers' view of the call for papers: finding, exporting, tagging
 * and adding papers. Assignments and decisions have their own controllers.
 * Routes bind {submission} through the conference (scoped bindings), so ids
 * from elsewhere are a 404.
 */
class SubmissionsController extends EditorController
{
    public function index(Request $request, Conference $conference): Response
    {
        $all = $this->papers($conference);
        $copies = $this->copies($all);

        return $this->page($conference, 'submissions', [
            'submissions' => $this->filter($all, $request)->map(fn (Submission $submission) => [
                ...SubmissionPresenter::adminRow($submission),
                'copyOf' => $copies[$submission->id] ?? [],
            ])->values(),
            'counts' => $all->countBy(fn (Submission $submission) => $submission->status->value),
            'filters' => [
                'q' => (string) $request->query('q', ''),
                'status' => SubmissionStatus::tryFrom((string) $request->query('status'))?->value,
                'topic' => $request->integer('topic') ?: null,
                'tag' => $request->query('tag'),
                'session' => $request->integer('session') ?: null,
            ],
            'topics' => $conference->topics->map(fn (Topic $topic) => ['id' => $topic->id, 'name' => $topic->translate('name')]),
            'specialSessions' => $conference->specialSessions->map(fn (SpecialSession $session) => ['id' => $session->id, 'name' => $session->translate('title')]),
            'tags' => $all->flatMap(fn (Submission $submission) => $submission->tags ?? [])->unique()->sort()->values(),
        ]);
    }

    /** The filtered list as an Excel file. */
    public function export(Request $request, Conference $conference): BinaryFileResponse
    {
        $papers = $this->filter($this->papers($conference), $request);

        return Spreadsheet::download(
            Str::slug($conference->acronym).'-articles',
            [
                'N°', 'Titre', 'Statut', 'Thématique', 'Session spéciale', 'Auteurs', 'E-mails', 'Affiliations',
                'Auteur correspondant', 'Mots-clés', 'Présentation souhaitée', 'Pages', 'Tour', 'Évaluations rendues',
                'Note moyenne', 'Étiquettes', 'Version finale', 'Copyright', 'Inscription', 'Soumis le',
            ],
            $papers->map(function (Submission $submission) {
                $authors = collect($submission->authors);

                return [
                    $submission->number,
                    $submission->title,
                    $submission->status->label(),
                    $submission->topic?->translate('name'),
                    $submission->specialSession?->translate('title'),
                    $authors->pluck('name')->join('; '),
                    $authors->pluck('email')->join('; '),
                    $authors->pluck('affiliation')->filter()->unique()->join('; '),
                    ($authors->firstWhere('corresponding', true) ?? $authors->first())['email'] ?? null,
                    $submission->keywords,
                    $submission->presentation?->label(),
                    $submission->pages,
                    $submission->round,
                    $submission->reviews->whereNotNull('submitted_at')->count(),
                    SubmissionPresenter::average($submission),
                    implode(', ', $submission->tags ?? []),
                    $submission->final_file_path ? 'Oui' : 'Non',
                    match ($submission->copyright_status?->value) {
                        'approved' => 'Validé',
                        'pending' => 'À vérifier',
                        'returned' => 'À corriger',
                        default => null,
                    },
                    $submission->registrations->first(fn (Registration $registration) => $registration->status->isActive())?->status->label(),
                    $submission->created_at?->toDateString(),
                ];
            })->values(),
        );
    }

    public function show(Conference $conference, Submission $submission): Response
    {
        $submission->load(['topic', 'specialSession', 'user', 'reviews.user', 'annexes', 'revisions', 'registrations']);
        $submission->setRelation('conference', $conference);
        $assigned = $submission->currentReviews()->pluck('user_id');

        return $this->page($conference, 'submission', [
            'submission' => SubmissionPresenter::forAdmin($submission),
            'copyOf' => $this->copies($this->papers($conference))[$submission->id] ?? [],
            // Best matches first, then the least busy.
            'candidates' => $conference->reviewers()
                ->withCount(['reviews as review_load' => fn ($query) => $query
                    ->whereNull('declined_at')
                    ->whereRelation('submission', 'conference_id', $conference->id)])
                ->orderBy('name')
                ->get()
                ->reject(fn (User $user) => $assigned->contains($user->id))
                ->map(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'affiliation' => $user->affiliation,
                    'load' => $user->getAttribute('review_load'),
                    'conflict' => ! SubmissionPresenter::canReview($submission, $user),
                    'sameInstitution' => ReviewerMatcher::sharesInstitution($submission, $user),
                    'matches' => ReviewerMatcher::matches($submission, $user),
                ])
                ->sortBy([
                    fn (array $a, array $b) => count($b['matches']) <=> count($a['matches']),
                    fn (array $a, array $b) => $a['load'] <=> $b['load'],
                ])
                ->values(),
            'defaultDueOn' => $this->defaultDueOn($conference)->toDateString(),
            'reviewMode' => $conference->review_mode->value,
            'copyrightRequired' => $conference->copyright_required,
            'knownTags' => $conference->submissions()->get(['tags'])->flatMap(fn (Submission $other) => $other->tags ?? [])->unique()->sort()->values(),
        ]);
    }

    /** Sending a paper for someone, for example one received by email. */
    public function create(Conference $conference): Response
    {
        return $this->page($conference, 'submission-create', SubmissionController::formProps($conference));
    }

    public function store(Request $request, Conference $conference): RedirectResponse
    {
        $email = Str::lower($request->validate(['author_email' => ['required', 'email']])['author_email']);
        $author = User::whereRaw('lower(email) = ?', [$email])->first();

        if (! $author) {
            throw ValidationException::withMessages([
                'author_email' => 'Aucun compte n’utilise cette adresse. Demandez à l’auteur de créer son compte d’abord.',
            ]);
        }

        $data = SubmissionForm::validate($request, $conference, $author, byOrganiser: true);
        $submission = SubmissionForm::create($conference, $author, $data, $conference->default_locale);

        Inertia::flash('toast', ['type' => 'success', 'message' => "Article n° {$submission->number} ajouté pour {$author->name}."]);

        return to_route('admin.conferences.submissions.show', [$conference, $submission]);
    }

    public function updateTags(Request $request, Conference $conference, Submission $submission): RedirectResponse
    {
        $request->validate([
            'tags' => ['present', 'array', 'max:10'],
            'tags.*' => ['required', 'string', 'max:40'],
        ]);

        $submission->update(['tags' => $request->collect('tags')->map(fn (string $tag) => trim($tag))->filter()->unique()->values()->all() ?: null]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Étiquettes enregistrées.']);

        return to_route('admin.conferences.submissions.show', [$conference, $submission]);
    }

    /** @return Collection<int, Submission> */
    private function papers(Conference $conference): Collection
    {
        return $conference->submissions()
            ->with(['topic', 'specialSession', 'reviews', 'registrations'])
            ->orderByDesc('number')
            ->get()
            ->toBase();
    }

    /**
     * Searching happens here and not in SQL because authors are stored as
     * JSON and accents must not matter; a conference has hundreds of papers,
     * not millions.
     *
     * @param  Collection<int, Submission>  $papers
     * @return Collection<int, Submission>
     */
    private function filter(Collection $papers, Request $request): Collection
    {
        $plain = fn (string $text) => Str::lower(Str::ascii($text));
        $words = array_filter(explode(' ', $plain((string) $request->query('q', ''))));
        $status = SubmissionStatus::tryFrom((string) $request->query('status'));
        $topic = $request->integer('topic');
        $session = $request->integer('session');
        $tag = $request->query('tag');

        return $papers->filter(function (Submission $submission) use ($plain, $words, $status, $topic, $session, $tag) {
            if (($status && $submission->status !== $status)
                || ($topic && $submission->topic_id !== $topic)
                || ($session && $submission->special_session_id !== $session)
                || (is_string($tag) && $tag !== '' && ! in_array($tag, $submission->tags ?? [], true))) {
                return false;
            }

            $text = $words === [] ? '' : $plain(implode(' ', [
                '#'.$submission->number,
                $submission->title,
                $submission->keywords,
                ...collect($submission->authors)->flatMap(fn (array $author) => [$author['name'], $author['email'], $author['affiliation'] ?? '']),
            ]));

            return collect($words)->every(fn (string $word) => str_contains($text, $word));
        });
    }

    /**
     * Papers that look like the same one sent twice, possibly from two
     * accounts, which the author's form cannot detect.
     *
     * @param  Collection<int, Submission>  $papers
     * @return array<int, list<int>> Numbers of the other copies, by submission id.
     */
    private function copies(Collection $papers): array
    {
        return $papers
            ->reject(fn (Submission $submission) => $submission->status === SubmissionStatus::Withdrawn)
            ->groupBy(fn (Submission $submission) => SubmissionForm::titleKey($submission->title))
            ->filter(fn (Collection $group) => $group->count() > 1)
            ->flatMap(fn (Collection $group) => $group->map(fn (Submission $submission) => [
                'id' => $submission->id,
                'others' => $group->reject(fn (Submission $other) => $other->id === $submission->id)->pluck('number')->values()->all(),
            ]))
            ->pluck('others', 'id')
            ->all();
    }

    /** A week before the notification date, or two weeks from now if that is too close. */
    private function defaultDueOn(Conference $conference): CarbonInterface
    {
        $due = $conference->notification_date->subWeek();

        return $due->lt(today()->addWeek()) ? today()->addWeeks(2) : $due;
    }
}
