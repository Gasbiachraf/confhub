<?php

namespace App\Http\Controllers\Reviews;

use App\Enums\Recommendation;
use App\Enums\ReviewCriterion;
use App\Enums\SubmissionStatus;
use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Notifications\ConferenceMail;
use App\Support\SubmissionPresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The reviewer's space: the papers assigned to them across every
 * conference, and the review form. What they see of each paper comes from
 * SubmissionPresenter::forReviewer, which applies the blind mode.
 */
class ReviewController extends Controller
{
    public function index(Request $request): Response
    {
        $reviews = $request->user()->reviews()
            ->whereNull('declined_at')
            ->with('submission.conference.establishment')
            ->orderBy('due_on')
            ->get()
            // Withdrawn papers no longer concern the reviewer.
            ->reject(fn (Review $review) => $review->submission->status === SubmissionStatus::Withdrawn);

        return Inertia::render('reviews/index', [
            'reviews' => $reviews->values()->map(fn (Review $review) => [
                'id' => $review->id,
                'dueOn' => $review->due_on->toDateString(),
                'submittedAt' => $review->submitted_at?->toIso8601String(),
                'open' => $review->isOpen(),
                'round' => $review->round,
                'paper' => [
                    'number' => $review->submission->number,
                    'title' => $review->submission->title,
                ],
                'conference' => [
                    'acronym' => $review->submission->conference->acronym,
                    'establishment' => $review->submission->conference->establishment->name,
                ],
            ]),
        ]);
    }

    public function show(Review $review): Response
    {
        Gate::authorize('view', $review);

        $review->load('submission.conference.establishment', 'submission.topic', 'submission.specialSession', 'submission.annexes', 'submission.revisions');
        $submission = $review->submission;

        return Inertia::render('reviews/show', [
            'review' => SubmissionPresenter::ownReview($review),
            'paper' => SubmissionPresenter::forReviewer($submission),
            'conference' => [
                'acronym' => $submission->conference->acronym,
                'name' => $submission->conference->translate('name', $submission->conference->default_locale),
            ],
            'canEdit' => $review->isOpen(),
            'canDecline' => $review->isOpen() && $review->isPending(),
            'criteria' => array_column(ReviewCriterion::cases(), 'value'),
        ]);
    }

    public function update(Request $request, Review $review): RedirectResponse
    {
        Gate::authorize('update', $review);

        $rules = [];

        foreach (ReviewCriterion::cases() as $criterion) {
            $rules["criteria.{$criterion->value}"] = ['required', 'integer', 'between:1,5'];
        }

        $data = $request->validate([
            ...$rules,
            'confidence' => ['required', 'integer', 'between:1,5'],
            'recommendation' => ['required', Rule::enum(Recommendation::class)],
            'comments' => ['required', 'string', 'min:30', 'max:10000'],
            'confidential_comments' => ['nullable', 'string', 'max:5000'],
        ]);

        $first = ! $review->isSubmitted();

        $review->update([
            ...$data,
            'criteria' => array_map('intval', $data['criteria']),
            // The overall score is always the average, never typed in.
            'score' => round(array_sum($data['criteria']) / count($data['criteria']), 1),
            'submitted_at' => $review->submitted_at ?? now(),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $first ? 'Évaluation envoyée. Merci !' : 'Évaluation mise à jour.',
        ]);

        return to_route('reviews.show', $review);
    }

    /** The reviewer cannot do it; whoever assigned them is told why. */
    public function decline(Request $request, Review $review): RedirectResponse
    {
        Gate::authorize('decline', $review);
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:500']]);

        $review->update(['declined_at' => now(), 'decline_reason' => $data['reason']]);
        $submission = $review->submission;

        $review->assigner?->notify(new ConferenceMail(
            $submission->conference,
            'review_declined',
            ['number' => $submission->number, 'title' => $submission->title, 'reviewer' => $request->user()->name],
            route('admin.conferences.submissions.show', [$submission->conference, $submission]),
            message: $data['reason'],
        ));

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Le comité est prévenu. Merci de votre réponse.']);

        return to_route('reviews.index');
    }
}
