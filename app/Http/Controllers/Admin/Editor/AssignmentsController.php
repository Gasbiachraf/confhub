<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Review;
use App\Models\Submission;
use App\Notifications\ConferenceMail;
use App\Notifications\ReviewRequested;
use App\Support\SubmissionPresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/** Who reviews a paper, by when, and chasing them. */
class AssignmentsController extends EditorController
{
    public function store(Request $request, Conference $conference, Submission $submission): RedirectResponse
    {
        $data = $request->validate([
            'user_id' => ['required', 'integer'],
            'due_on' => ['required', 'date', 'after_or_equal:today'],
        ]);

        $reviewer = $conference->reviewers()->whereKey($data['user_id'])->first();

        $refusal = match (true) {
            $reviewer === null => 'Choisissez un membre du comité de lecture.',
            ! SubmissionPresenter::canReview($submission, $reviewer) => 'Cette personne est auteur de l’article : elle ne peut pas l’évaluer.',
            ! $submission->status->awaitsCommittee() => $submission->status === SubmissionStatus::RevisionRequested
                ? 'L’auteur doit d’abord envoyer sa version révisée.'
                : 'Cet article a déjà reçu sa décision.',
            $submission->file_path === null => 'L’auteur n’a pas encore envoyé le PDF.',
            $submission->currentReviews()->contains('user_id', $reviewer->id) => 'Cette personne a déjà été sollicitée pour cet article.',
            default => null,
        };

        if ($refusal !== null) {
            throw ValidationException::withMessages(['user_id' => $refusal]);
        }

        DB::transaction(function () use ($submission, $reviewer, $data, $request) {
            $review = $submission->reviews()->create([
                'user_id' => $reviewer->id,
                'assigned_by' => $request->user()->id,
                'round' => $submission->round,
                'due_on' => $data['due_on'],
            ]);

            if ($submission->status === SubmissionStatus::Submitted) {
                $submission->moveTo(SubmissionStatus::UnderReview);
            }

            $reviewer->notify(new ReviewRequested($review));
        });

        return $this->done($conference, $submission, "{$reviewer->name} a été invité(e) à évaluer l’article.");
    }

    /** Another due date for one reviewer; reminders start over from it. */
    public function update(Request $request, Conference $conference, Submission $submission, Review $review): RedirectResponse
    {
        $data = $request->validate(['due_on' => ['required', 'date', 'after_or_equal:today']]);

        $review->update([...$data, 'reminders' => 0]);

        return $this->done($conference, $submission, 'Nouvelle échéance enregistrée.');
    }

    public function remind(Conference $conference, Submission $submission, Review $review): RedirectResponse
    {
        $review->setRelation('submission', $submission->setRelation('conference', $conference));

        if (! $review->isOpen() || ! $review->isPending()) {
            return $this->done($conference, $submission, 'Cette évaluation n’est plus attendue.', 'error');
        }

        $review->user->notify(ConferenceMail::forReviewer(
            today()->gt($review->due_on) ? 'review_overdue' : 'review_due_soon',
            $review,
        ));

        return $this->done($conference, $submission, "Relance envoyée à {$review->user->name}.");
    }

    public function destroy(Conference $conference, Submission $submission, Review $review): RedirectResponse
    {
        if ($review->isSubmitted()) {
            return $this->done($conference, $submission, 'Une évaluation rendue ne peut pas être retirée.', 'error');
        }

        DB::transaction(function () use ($submission, $review) {
            $review->delete();

            // Back to the author's hands only if nobody ever had the paper.
            if ($submission->status === SubmissionStatus::UnderReview && $submission->round === 1 && ! $submission->reviews()->exists()) {
                $submission->moveTo(SubmissionStatus::Submitted);
            }
        });

        return $this->done($conference, $submission, 'Évaluateur retiré.');
    }

    private function done(Conference $conference, Submission $submission, string $message, string $type = 'success'): RedirectResponse
    {
        Inertia::flash('toast', ['type' => $type, 'message' => $message]);

        return to_route('admin.conferences.submissions.show', [$conference, $submission]);
    }
}
