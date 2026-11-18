<?php

namespace App\Http\Controllers\Reviews;

use App\Enums\Recommendation;
use App\Enums\SubmissionStatus;
use App\Http\Controllers\Controller;
use App\Models\Review;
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
                'open' => $review->submission->status === SubmissionStatus::UnderReview,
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

        $review->load('submission.conference.establishment', 'submission.topic');
        $submission = $review->submission;

        return Inertia::render('reviews/show', [
            'review' => SubmissionPresenter::ownReview($review),
            'paper' => SubmissionPresenter::forReviewer($submission),
            'conference' => [
                'acronym' => $submission->conference->acronym,
                'name' => $submission->conference->translate('name', $submission->conference->default_locale),
            ],
            'canEdit' => $submission->status === SubmissionStatus::UnderReview,
        ]);
    }

    public function update(Request $request, Review $review): RedirectResponse
    {
        Gate::authorize('update', $review);

        $data = $request->validate([
            'score' => ['required', 'integer', 'between:1,5'],
            'recommendation' => ['required', Rule::enum(Recommendation::class)],
            'comments' => ['required', 'string', 'min:30', 'max:10000'],
            'confidential_comments' => ['nullable', 'string', 'max:5000'],
        ]);

        $first = ! $review->isSubmitted();

        $review->update([
            ...$data,
            'submitted_at' => $review->submitted_at ?? now(),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $first ? 'Évaluation envoyée. Merci !' : 'Évaluation mise à jour.',
        ]);

        return to_route('reviews.show', $review);
    }
}
