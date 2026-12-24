<?php

namespace App\Enums;

/**
 * The life of a paper. Every status change goes through canMoveTo(), so the
 * allowed transitions are written down once, here.
 */
enum SubmissionStatus: string
{
    case Submitted = 'submitted';
    case UnderReview = 'under_review';
    case RevisionRequested = 'revision_requested';
    case Accepted = 'accepted';
    case Rejected = 'rejected';
    case Withdrawn = 'withdrawn';

    /** @return list<self> */
    public function next(): array
    {
        return match ($this) {
            // A paper can be rejected without review ("desk reject").
            self::Submitted => [self::UnderReview, self::Rejected, self::Withdrawn],
            // Back to Submitted when the last reviewer is removed.
            self::UnderReview => [self::Submitted, self::RevisionRequested, self::Accepted, self::Rejected, self::Withdrawn],
            // Back in review once the author sends the revised paper.
            self::RevisionRequested => [self::UnderReview, self::Rejected, self::Withdrawn],
            self::Accepted, self::Rejected, self::Withdrawn => [],
        };
    }

    public function canMoveTo(self $status): bool
    {
        return in_array($status, $this->next(), true);
    }

    /** Not decided yet, whoever has to act next. */
    public function isOpen(): bool
    {
        return $this->awaitsCommittee() || $this === self::RevisionRequested;
    }

    /** In the committee's hands: reviewers can be assigned and a decision taken. */
    public function awaitsCommittee(): bool
    {
        return $this === self::Submitted || $this === self::UnderReview;
    }

    public function isDecided(): bool
    {
        return $this === self::Accepted || $this === self::Rejected;
    }

    /** French label, for the back office and its exports. */
    public function label(): string
    {
        return match ($this) {
            self::Submitted => 'Enregistré',
            self::UnderReview => 'En évaluation',
            self::RevisionRequested => 'Révision demandée',
            self::Accepted => 'Accepté',
            self::Rejected => 'Refusé',
            self::Withdrawn => 'Retiré',
        };
    }
}
