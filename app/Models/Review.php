<?php

namespace App\Models;

use App\Enums\Recommendation;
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
 * @property int|null $score
 * @property Recommendation|null $recommendation
 * @property Carbon|null $submitted_at
 */
#[Fillable([
    'user_id', 'due_on', 'score', 'recommendation', 'comments',
    'confidential_comments', 'submitted_at',
])]
class Review extends Model
{
    protected function casts(): array
    {
        return [
            'due_on' => 'date',
            'recommendation' => Recommendation::class,
            'submitted_at' => 'datetime',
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

    public function isSubmitted(): bool
    {
        return $this->submitted_at !== null;
    }
}
