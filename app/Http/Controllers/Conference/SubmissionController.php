<?php

namespace App\Http\Controllers\Conference;

use App\Enums\CopyrightStatus;
use App\Enums\PresentationType;
use App\Enums\RevisionKind;
use App\Enums\SubmissionStatus;
use App\Http\Controllers\Controller;
use App\Models\Conference;
use App\Models\Review;
use App\Models\Submission;
use App\Notifications\ConferenceMail;
use App\Support\ConferencePresenter;
use App\Support\Pdf\PdfPages;
use App\Support\PrivateFile;
use App\Support\SubmissionForm;
use App\Support\SubmissionPresenter;
use App\Tenancy\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The author's side, on the conference site and in its language: submit a
 * paper, correct it, follow it, revise it, withdraw it, and send the final
 * version with its copyright form.
 *
 * Papers are always looked up through the current conference and the
 * current user, so another author's paper is a 404.
 */
class SubmissionController extends Controller
{
    public function __construct(private Tenant $tenant) {}

    public function create(Request $request): Response
    {
        $conference = $this->tenant->conference();
        $user = $request->user();

        return Inertia::render('conference/submit', [
            'open' => $conference->acceptsSubmissions(),
            ...self::formProps($conference),
            'author' => ['name' => $user->name, 'email' => $user->email, 'affiliation' => $user->affiliation],
            'paper' => null,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $conference = $this->tenant->conference();

        if (! $conference->acceptsSubmissions()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => __('submissions.flash.closed')]);

            return redirect($conference->path().'/submit');
        }

        $data = SubmissionForm::validate($request, $conference, $request->user());
        $submission = SubmissionForm::create($conference, $request->user(), $data, app()->getLocale());

        return $this->back($submission, 'received');
    }

    public function edit(Request $request, string $submission): Response|RedirectResponse
    {
        $paper = $this->find($request, $submission);

        if (! $request->user()->can('edit', $paper)) {
            return redirect($this->tenant->conference()->path().'/submissions/'.$paper->id);
        }

        return Inertia::render('conference/submit', [
            'open' => true,
            ...self::formProps($this->tenant->conference()),
            'author' => null,
            'paper' => SubmissionPresenter::editable($paper),
        ]);
    }

    public function update(Request $request, string $submission): RedirectResponse
    {
        $paper = $this->find($request, $submission);
        Gate::authorize('edit', $paper);

        $conference = $this->tenant->conference();
        SubmissionForm::update($conference, $paper, SubmissionForm::validate($request, $conference, $request->user(), $paper));

        return $this->back($paper, 'updated');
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
        $user = $request->user();

        return Inertia::render('conference/submission', [
            'submission' => SubmissionPresenter::forAuthor($paper),
            'keyDates' => ConferencePresenter::keyDates($conference),
            'can' => [
                'edit' => $user->can('edit', $paper),
                'withdraw' => $user->can('withdraw', $paper),
                'revise' => $user->can('revise', $paper),
                'uploadFinal' => $user->can('uploadFinal', $paper),
                'uploadCopyright' => $user->can('uploadCopyright', $paper),
            ],
            'copyright' => $conference->copyright_required && $paper->status === SubmissionStatus::Accepted
                ? SubmissionPresenter::copyright($paper, $user)
                : null,
            'maxFileKb' => SubmissionForm::MAX_PDF_KB,
            'pageLimits' => ['min' => $conference->min_pages, 'max' => $conference->max_pages],
        ]);
    }

    public function withdraw(Request $request, string $submission): RedirectResponse
    {
        $paper = $this->find($request, $submission);
        Gate::authorize('withdraw', $paper);

        $paper->moveTo(SubmissionStatus::Withdrawn);

        return $this->back($paper, 'withdrawn');
    }

    /**
     * The revised paper. A major revision opens a new round with the same
     * reviewers; a minor one is checked by the organisers.
     */
    public function revise(Request $request, string $submission): RedirectResponse
    {
        $conference = $this->tenant->conference();
        $paper = $this->find($request, $submission);

        if ($paper->openRevision()?->isLate()) {
            return $this->back($paper, 'late', 'error');
        }

        Gate::authorize('revise', $paper);

        $data = $request->validate([
            'paper' => SubmissionForm::pdfRules($conference),
            'response' => ['required', 'string', 'min:20', 'max:10000'],
        ]);

        $path = PrivateFile::store($data['paper'], "submissions/{$conference->id}");
        $pages = PdfPages::count($data['paper']->getRealPath());

        DB::transaction(function () use ($paper, $data, $path, $pages) {
            $revision = $paper->openRevision();
            $revision->update([
                'previous_file_path' => $paper->file_path,
                'response' => $data['response'],
                'submitted_at' => now(),
            ]);

            $reviewed = $paper->currentReviews()->filter(fn (Review $review) => $review->isSubmitted());
            $paper->fill(['file_path' => $path, 'pages' => $pages, 'round' => $paper->round + 1]);
            $paper->moveTo(SubmissionStatus::UnderReview);

            if ($revision->kind !== RevisionKind::Major) {
                return;
            }

            foreach ($reviewed as $previous) {
                $review = $paper->reviews()->create([
                    'user_id' => $previous->user_id,
                    'assigned_by' => $previous->assigned_by,
                    'round' => $paper->round,
                    'due_on' => today()->addWeeks(2),
                ]);
                $review->setRelation('submission', $paper);
                $previous->user->notify(ConferenceMail::forReviewer('review_round', $review));
            }
        });

        return $this->back($paper, 'revised');
    }

    public function uploadFinal(Request $request, string $submission): RedirectResponse
    {
        $conference = $this->tenant->conference();
        $paper = $this->find($request, $submission);

        if ($paper->status === SubmissionStatus::Accepted && ! $conference->acceptsFinalVersions()) {
            return $this->back($paper, 'late', 'error');
        }

        Gate::authorize('uploadFinal', $paper);
        $request->validate(['paper' => SubmissionForm::pdfRules($conference)]);

        $previous = $paper->final_file_path;
        $paper->update([
            'final_file_path' => PrivateFile::store($request->file('paper'), "submissions/{$conference->id}/final"),
            'final_pages' => PdfPages::count($request->file('paper')->getRealPath()),
            'final_submitted_at' => now(),
        ]);

        if ($previous) {
            Storage::disk('local')->delete($previous);
        }

        return $this->back($paper, 'final_uploaded');
    }

    public function uploadCopyright(Request $request, string $submission): RedirectResponse
    {
        $conference = $this->tenant->conference();
        $paper = $this->find($request, $submission);
        Gate::authorize('uploadCopyright', $paper);

        $request->validate(['form' => ['required', 'file', 'mimes:pdf', 'max:'.SubmissionForm::MAX_PDF_KB]]);

        $previous = $paper->copyright_path;
        $paper->update([
            'copyright_path' => PrivateFile::store($request->file('form'), "submissions/{$conference->id}/copyright"),
            'copyright_status' => CopyrightStatus::Pending,
            'copyright_note' => null,
            'copyright_submitted_at' => now(),
        ]);

        if ($previous) {
            Storage::disk('local')->delete($previous);
        }

        return $this->back($paper, 'copyright');
    }

    /**
     * What the paper form needs, shared with the organisers' own version.
     *
     * @return array<string, mixed>
     */
    public static function formProps(Conference $conference): array
    {
        return [
            'deadline' => ($conference->abstract_deadline ?? $conference->submission_deadline)->toDateString(),
            // Set only when the PDF may come after the abstract.
            'paperDeadline' => $conference->abstract_deadline ? $conference->submission_deadline->toDateString() : null,
            'topics' => ConferencePresenter::topics($conference),
            'specialSessions' => ConferencePresenter::specialSessions($conference),
            'presentations' => collect(PresentationType::cases())
                ->reject(fn (PresentationType $type) => $type === PresentationType::Online && ! $conference->offers_online)
                ->map(fn (PresentationType $type) => $type->value)
                ->values(),
            'rules' => ConferencePresenter::paperRules($conference),
            'maxFileKb' => SubmissionForm::MAX_PDF_KB,
            'maxAnnexes' => SubmissionForm::MAX_ANNEXES,
            'annexTypes' => SubmissionForm::ANNEX_TYPES,
        ];
    }

    private function back(Submission $paper, string $message, string $type = 'success'): RedirectResponse
    {
        Inertia::flash('toast', ['type' => $type, 'message' => __("submissions.flash.{$message}")]);

        return redirect($this->tenant->conference()->path().'/submissions/'.$paper->id);
    }

    /** The current user's paper in the current conference, or a 404. */
    private function find(Request $request, string $id): Submission
    {
        $submission = $this->tenant->conference()->submissions()
            ->where('user_id', $request->user()->id)
            ->with(['topic', 'specialSession', 'reviews', 'annexes', 'revisions'])
            ->findOrFail((int) $id);

        $submission->setRelation('conference', $this->tenant->conference());

        return $submission;
    }
}
