<?php

namespace App\Support;

use App\Enums\Publisher;
use App\Enums\ReviewMode;
use App\Enums\SubmissionStatus;
use App\Models\Registration;
use App\Models\Review;
use App\Models\Revision;
use App\Models\Submission;
use App\Models\SubmissionAnnex;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Props for papers and reviews, one method per audience.
 *
 * Blind review is enforced here, where the props are built: whatever a
 * method leaves out never reaches that audience's browser.
 * - Authors never see who reviewed them, nor the confidential comments.
 * - Reviewers see the authors only in single blind.
 * - The organisers see everything.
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
            'specialSession' => $submission->specialSession?->translate('title'),
            'presentation' => $submission->presentation?->value,
            'status' => $submission->status->value,
            'round' => $submission->round,
            'pages' => $submission->pages,
            'submittedAt' => $submission->created_at?->toIso8601String(),
            'decidedAt' => $submission->decided_at?->toIso8601String(),
            'paperUrl' => $submission->file_path ? self::file($submission, 'paper') : null,
            'finalUrl' => $submission->final_file_path ? self::file($submission, 'final') : null,
            'finalSubmittedAt' => $submission->final_submitted_at?->toIso8601String(),
            'annexes' => $submission->annexes->map(fn (SubmissionAnnex $annex) => [
                'id' => $annex->id,
                'name' => $annex->name,
                'size' => $annex->size,
                'url' => route('submissions.annex', [$submission, $annex]),
            ]),
        ];
    }

    private static function file(Submission $submission, string $version): string
    {
        return route('submissions.file', [$submission, $version]);
    }

    /** @return array<string, mixed> */
    private static function revision(Submission $submission, Revision $revision): array
    {
        return [
            'round' => $revision->round,
            'kind' => $revision->kind->value,
            'message' => $revision->message,
            'dueOn' => $revision->due_on->toDateString(),
            'late' => $revision->isLate(),
            'response' => $revision->response,
            'submittedAt' => $revision->submitted_at?->toIso8601String(),
            'previousUrl' => $revision->previous_file_path ? self::file($submission, 'v'.$revision->round) : null,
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
            'revisions' => $submission->revisions->map(fn (Revision $revision) => self::revision($submission, $revision)),
            // Reviews are shown once their round is decided, numbered,
            // without names and without what was written for the committee only.
            'reviews' => $submission->reviews
                ->filter(fn (Review $review) => $review->isSubmitted() && (
                    $decided
                    || $review->round < $submission->round
                    || $submission->status === SubmissionStatus::RevisionRequested
                ))
                ->groupBy('round')
                ->flatMap(fn (Collection $reviews) => $reviews->values()->map(fn (Review $review, int $index) => [
                    'round' => $review->round,
                    'label' => $index + 1,
                    'score' => $review->score,
                    'criteria' => $review->criteria,
                    'comments' => $review->comments,
                ]))
                ->values(),
        ];
    }

    /**
     * The paper as the edit form loads it.
     *
     * @return array<string, mixed>
     */
    public static function editable(Submission $submission): array
    {
        return [
            'id' => $submission->id,
            'number' => $submission->number,
            'topic_id' => $submission->topic_id,
            'special_session_id' => $submission->special_session_id,
            'presentation' => $submission->presentation?->value,
            'title' => $submission->title,
            'abstract' => $submission->abstract,
            'keywords' => $submission->keywords,
            'authors' => $submission->authors,
            'hasFile' => $submission->file_path !== null,
            'annexes' => $submission->annexes->map->only(['id', 'name']),
        ];
    }

    /**
     * What the author of an accepted paper has to sign, and where it stands.
     *
     * @return array<string, mixed>
     */
    public static function copyright(Submission $submission, User $author): array
    {
        $conference = $submission->conference;

        return [
            'status' => $submission->copyright_status?->value,
            'note' => $submission->copyright_note,
            'url' => $submission->copyright_path ? self::file($submission, 'copyright') : null,
            // "Other" is a setting for organisers, not a name to show authors.
            'publisher' => $conference->copyright_publisher === Publisher::Other ? null : $conference->copyright_publisher?->label(),
            'formUrl' => $conference->copyright_form_path ? url($conference->path().'/documents/copyright') : null,
            // IEEE's own online form, filled in with this paper's details.
            'ieee' => $conference->copyright_publisher === Publisher::Ieee
                ? IeeeCopyrightForm::fields($submission, $author)
                : null,
        ];
    }

    /** @return array<string, mixed> */
    public static function forReviewer(Submission $submission): array
    {
        $blind = $submission->conference->review_mode === ReviewMode::DoubleBlind;
        $paper = self::paper($submission);

        return [
            ...$paper,
            // A file name often carries its author's name.
            'annexes' => $paper['annexes']->map(fn (array $annex, int $index) => [...$annex, 'name' => 'Annexe '.($index + 1)]),
            'finalUrl' => $blind ? null : $paper['finalUrl'],
            'authors' => $blind ? null : $submission->authors,
            'blind' => $blind,
            'revisions' => $submission->revisions->map(fn (Revision $revision) => self::revision($submission, $revision)),
        ];
    }

    /** @return array<string, mixed> */
    public static function forAdmin(Submission $submission): array
    {
        return [
            ...self::paper($submission),
            'authors' => $submission->authors,
            'submitter' => ['name' => $submission->user->name, 'email' => $submission->user->email],
            'originalityAcceptedAt' => $submission->originality_accepted_at?->toIso8601String(),
            'tags' => $submission->tags ?? [],
            'finalPages' => $submission->final_pages,
            'decisionMessage' => $submission->decision_message,
            'copyright' => [
                'status' => $submission->copyright_status?->value,
                'note' => $submission->copyright_note,
                'url' => $submission->copyright_path ? self::file($submission, 'copyright') : null,
                'submittedAt' => $submission->copyright_submitted_at?->toIso8601String(),
            ],
            'revisions' => $submission->revisions->map(fn (Revision $revision) => self::revision($submission, $revision)),
            'registrations' => $submission->registrations->map(fn (Registration $registration) => [
                'number' => $registration->number,
                'name' => $registration->name,
                'status' => $registration->status->value,
            ]),
            'reviews' => $submission->reviews->map(fn (Review $review) => [
                'id' => $review->id,
                'round' => $review->round,
                'reviewer' => ['id' => $review->user->id, 'name' => $review->user->name, 'email' => $review->user->email],
                'dueOn' => $review->due_on->toDateString(),
                'submittedAt' => $review->submitted_at?->toIso8601String(),
                'declinedAt' => $review->declined_at?->toIso8601String(),
                'declineReason' => $review->decline_reason,
                'score' => $review->score,
                'criteria' => $review->criteria,
                'confidence' => $review->confidence,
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
        $active = $submission->currentReviews()->filter(fn (Review $review) => $review->declined_at === null);
        $done = $active->filter(fn (Review $review) => $review->isSubmitted());

        return [
            'id' => $submission->id,
            'number' => $submission->number,
            'title' => $submission->title,
            'topic' => $submission->topic?->translate('name'),
            'authors' => collect($submission->authors)->pluck('name')->join(', '),
            'status' => $submission->status->value,
            'round' => $submission->round,
            'tags' => $submission->tags ?? [],
            'submittedAt' => $submission->created_at?->toIso8601String(),
            'reviewsAssigned' => $active->count(),
            'reviewsDone' => $done->count(),
            'averageScore' => self::average($submission),
            'hasPaper' => $submission->file_path !== null,
            'hasFinal' => $submission->final_file_path !== null,
        ];
    }

    /** Average score of the latest round that has reviews. */
    public static function average(Submission $submission): ?float
    {
        $done = $submission->reviews->filter(fn (Review $review) => $review->isSubmitted());

        return $done->isEmpty() ? null : round((float) $done->where('round', $done->max('round'))->avg('score'), 1);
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
            'round' => $review->round,
            'dueOn' => $review->due_on->toDateString(),
            'submittedAt' => $review->submitted_at?->toIso8601String(),
            'score' => $review->score,
            'criteria' => (object) ($review->criteria ?? []),
            'confidence' => $review->confidence,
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
