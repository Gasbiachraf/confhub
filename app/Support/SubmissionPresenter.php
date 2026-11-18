<?php

namespace App\Support;

use App\Enums\ReviewMode;
use App\Models\Review;
use App\Models\Submission;
use App\Models\User;

/**
 * Props for papers and reviews, one method per audience.
 *
 * Blind review is enforced here, where the props are built: whatever a
 * method leaves out never reaches that audience's browser.
 * - Authors never see who reviewed them, nor the confidential comments.
 * - Reviewers see the authors only in single blind.
 * - The organising establishment sees everything.
 */
class SubmissionPresenter
{
    /**
     * Fields every audience may see.
     *
     * @return array<string, mixed>
     */
    private static function paper(Submission $submission): array
    {
        return [
            'id' => $submission->id,
            'number' => $submission->number,
            'title' => $submission->title,
            'abstract' => $submission->abstract,
            'keywords' => $submission->keywords,
            'topic' => $submission->topic?->translate('name'),
            'status' => $submission->status->value,
            'submittedAt' => $submission->created_at?->toIso8601String(),
            'decidedAt' => $submission->decided_at?->toIso8601String(),
            'paperUrl' => route('submissions.file', [$submission, 'paper']),
            'finalUrl' => $submission->final_file_path ? route('submissions.file', [$submission, 'final']) : null,
            'finalSubmittedAt' => $submission->final_submitted_at?->toIso8601String(),
        ];
    }

    /** @return array<string, mixed> */
    public static function forAuthor(Submission $submission): array
    {
        $decided = $submission->status->isDecided();

        return [
            ...self::paper($submission),
            'authors' => $submission->authors,
            'decisionMessage' => $decided ? $submission->decision_message : null,
            // Reviews are shown after the decision, numbered, without names
            // and without what was written for the committee only.
            'reviews' => $decided
                ? $submission->reviews
                    ->filter(fn (Review $review) => $review->isSubmitted())
                    ->values()
                    ->map(fn (Review $review, int $index) => [
                        'label' => $index + 1,
                        'score' => $review->score,
                        'comments' => $review->comments,
                    ])
                : [],
        ];
    }

    /** @return array<string, mixed> */
    public static function forReviewer(Submission $submission): array
    {
        $blind = $submission->conference->review_mode === ReviewMode::DoubleBlind;

        return [
            ...self::paper($submission),
            'authors' => $blind ? null : $submission->authors,
            'blind' => $blind,
        ];
    }

    /** @return array<string, mixed> */
    public static function forAdmin(Submission $submission): array
    {
        return [
            ...self::paper($submission),
            'authors' => $submission->authors,
            'submitter' => ['name' => $submission->user->name, 'email' => $submission->user->email],
            'decisionMessage' => $submission->decision_message,
            'reviews' => $submission->reviews->map(fn (Review $review) => [
                'id' => $review->id,
                'reviewer' => ['id' => $review->user->id, 'name' => $review->user->name, 'email' => $review->user->email],
                'dueOn' => $review->due_on->toDateString(),
                'submittedAt' => $review->submitted_at?->toIso8601String(),
                'score' => $review->score,
                'recommendation' => $review->recommendation?->value,
                'comments' => $review->comments,
                'confidentialComments' => $review->confidential_comments,
            ]),
        ];
    }

    /**
     * One row of the admin list.
     *
     * @return array<string, mixed>
     */
    public static function adminRow(Submission $submission): array
    {
        $done = $submission->reviews->filter(fn (Review $review) => $review->isSubmitted());

        return [
            'id' => $submission->id,
            'number' => $submission->number,
            'title' => $submission->title,
            'topic' => $submission->topic?->translate('name'),
            'authors' => collect($submission->authors)->pluck('name')->join(', '),
            'status' => $submission->status->value,
            'submittedAt' => $submission->created_at?->toIso8601String(),
            'reviewsAssigned' => $submission->reviews->count(),
            'reviewsDone' => $done->count(),
            'averageScore' => $done->isEmpty() ? null : round($done->avg('score'), 1),
            'hasFinal' => $submission->final_file_path !== null,
        ];
    }

    /**
     * A reviewer's own review, as they see it.
     *
     * @return array<string, mixed>
     */
    public static function ownReview(Review $review): array
    {
        return [
            'id' => $review->id,
            'dueOn' => $review->due_on->toDateString(),
            'submittedAt' => $review->submitted_at?->toIso8601String(),
            'score' => $review->score,
            'recommendation' => $review->recommendation?->value,
            'comments' => $review->comments,
            'confidentialComments' => $review->confidential_comments,
        ];
    }

    /** Whether the user could review this paper (no conflict of interest). */
    public static function canReview(Submission $submission, User $user): bool
    {
        return ! $submission->isAuthoredBy($user);
    }
}
