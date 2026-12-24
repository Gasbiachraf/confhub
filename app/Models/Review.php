<?php

namespace App\Models;

use App\Enums\Recommendation;
use App\Enums\SubmissionStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * One reviewer's assignment on one paper, and their review once written.
 *
 * @property int $id
 * @property int $submission_id
 * @property int $user_id
 * @property Carbon $due_on
 * @property int $round
 * @property float|null $score
 * @property array<string, int>|null $criteria
 * @property int|null $confidence
 * @property int $reminders
 * @property Recommendation|null $recommendation
 * @property Carbon|null $submitted_at
 * @property Carbon|null $declined_at
 */
#[Fillable([
    'user_id', 'due_on', 'score', 'recommendation', 'comments',
    'confidential_comments', 'submitted_at', 'round', 'assigned_by', 'criteria',
    'confidence', 'reminders', 'declined_at', 'decline_reason',
])]
class Review extends Model
{
    protected $attributes = ['round' => 1, 'reminders' => 0];

    protected function casts(): array
    {
        return [
            'due_on' => 'date',
            'recommendation' => Recommendation::class,
            'submitted_at' => 'datetime',
            'declined_at' => 'datetime',
            'score' => 'float',
            'criteria' => 'array',
        ];
    }

    /** @return BelongsTo<Submission, $this> */
    public function submission(): BelongsTo
    {
        return $this->belongsTo(Submission::class);
    }

    /**
     * The reviewer.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<User, $this> */
    public function assigner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }

    /** The paper is still being reviewed, in the round this review is for. */
    public function isOpen(): bool
    {
        return $this->submission->status === SubmissionStatus::UnderReview
            && $this->submission->round === $this->round
            && $this->declined_at === null;
    }

    /** Still expected from the reviewer. */
    public function isPending(): bool
    {
        return $this->submitted_at === null && $this->declined_at === null;
    }

    public function isSubmitted(): bool
    {
        return $this->submitted_at !== null;
    }
}
