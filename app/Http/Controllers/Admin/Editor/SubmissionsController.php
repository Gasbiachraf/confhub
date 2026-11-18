<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Review;
use App\Models\Submission;
use App\Models\User;
use App\Notifications\DecisionMade;
use App\Notifications\ReviewRequested;
use App\Support\SubmissionPresenter;
use Carbon\CarbonInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The organisers' view of the call for papers: every paper, its reviewers
 * and the decision. Routes bind {submission} and {review} through the
 * conference (scoped bindings), so ids from elsewhere are a 404.
 */
class SubmissionsController extends EditorController
{
    public function index(Request $request, Conference $conference): Response
    {
        $status = SubmissionStatus::tryFrom((string) $request->query('status'));

        $submissions = $conference->submissions()
            ->with(['topic', 'reviews'])
            ->when($status, fn ($query) => $query->where('status', $status))
            ->orderByDesc('number')
            ->get();

        return $this->page($conference, 'submissions', [
            'submissions' => $submissions->map(fn (Submission $submission) => SubmissionPresenter::adminRow($submission)),
            'counts' => $conference->submissions()
                ->selectRaw('status, count(*) as total')
                ->groupBy('status')
                ->pluck('total', 'status'),
            'status' => $status?->value,
        ]);
    }

    public function show(Conference $conference, Submission $submission): Response
    {
        $submission->load(['topic', 'user', 'reviews.user']);
        $submission->setRelation('conference', $conference);

        $assigned = $submission->reviews->pluck('user_id');

        return $this->page($conference, 'submission', [
            'submission' => SubmissionPresenter::forAdmin($submission),
            'candidates' => $conference->reviewers()
                ->withCount(['reviews as review_load' => fn ($query) => $query->whereRelation('submission', 'conference_id', $conference->id)])
                ->orderBy('name')
                ->get()
                ->reject(fn (User $user) => $assigned->contains($user->id))
                ->values()
                ->map(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'load' => $user->review_load,
                    'conflict' => ! SubmissionPresenter::canReview($submission, $user),
                ]),
            'defaultDueOn' => $this->defaultDueOn($conference)->toDateString(),
            'reviewMode' => $conference->review_mode->value,
        ]);
    }

    public function assign(Request $request, Conference $conference, Submission $submission): RedirectResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer'],
            'due_on' => ['required', 'date', 'after_or_equal:today'],
        ]);

        $reviewer = $conference->reviewers()->whereKey($data['user_id'])->first();

        if (! $reviewer) {
            throw ValidationException::withMessages(['user_id' => 'Choisissez un membre du comité de lecture.']);
        }

        if (! SubmissionPresenter::canReview($submission, $reviewer)) {
            throw ValidationException::withMessages(['user_id' => 'Cette personne est auteur de l’article : elle ne peut pas l’évaluer.']);
        }

        if (! $submission->status->isOpen()) {
            throw ValidationException::withMessages(['user_id' => 'Cet article a déjà reçu sa décision.']);
        }

        if ($submission->reviews()->where('user_id', $reviewer->id)->exists()) {
            throw ValidationException::withMessages(['user_id' => 'Cette personne évalue déjà l’article.']);
        }

        DB::transaction(function () use ($submission, $reviewer, $data) {
            $review = $submission->reviews()->create([
                'user_id' => $reviewer->id,
                'due_on' => $data['due_on'],
            ]);

            if ($submission->status === SubmissionStatus::Submitted) {
                $submission->moveTo(SubmissionStatus::UnderReview);
            }

            $reviewer->notify(new ReviewRequested($review));
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$reviewer->name} a été invité(e) à évaluer l’article."]);

        return to_route('admin.conferences.submissions.show', [$conference, $submission]);
    }

    public function unassign(Conference $conference, Submission $submission, Review $review): RedirectResponse
    {
        if ($review->isSubmitted()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Une évaluation rendue ne peut pas être retirée.']);

            return back();
        }

        DB::transaction(function () use ($submission, $review) {
            $review->delete();

            if ($submission->status === SubmissionStatus::UnderReview && ! $submission->reviews()->exists()) {
                $submission->moveTo(SubmissionStatus::Submitted);
            }
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Évaluateur retiré.']);

        return to_route('admin.conferences.submissions.show', [$conference, $submission]);
    }

    public function decide(Request $request, Conference $conference, Submission $submission): RedirectResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in([SubmissionStatus::Accepted->value, SubmissionStatus::Rejected->value])],
            'message' => ['nullable', 'string', 'max:5000'],
        ]);

        $decision = SubmissionStatus::from($data['decision']);

        if (! $submission->status->canMoveTo($decision)) {
            throw ValidationException::withMessages(['decision' => 'Cet article ne peut plus recevoir de décision.']);
        }

        DB::transaction(function () use ($submission, $decision, $data) {
            $submission->decision_message = $data['message'] ?? null;
            $submission->decided_at = now();
            $submission->moveTo($decision);

            $submission->user->notify(new DecisionMade($submission));
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $decision === SubmissionStatus::Accepted
                ? 'Article accepté. L’auteur a été prévenu par e-mail.'
                : 'Article refusé. L’auteur a été prévenu par e-mail.',
        ]);

        return to_route('admin.conferences.submissions.show', [$conference, $submission]);
    }

    /** A week before the notification date, or two weeks from now if that is too close. */
    private function defaultDueOn(Conference $conference): CarbonInterface
    {
        $due = $conference->notification_date->subWeek();

        return $due->lt(today()->addWeek()) ? today()->addWeeks(2) : $due;
    }
}
