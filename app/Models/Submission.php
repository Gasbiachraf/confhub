<?php

namespace App\Models;

use App\Enums\SubmissionStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use LogicException;

/**
 * @property int $id
 * @property int $conference_id
 * @property int $user_id
 * @property int $number
 * @property list<array{name: string, email: string, affiliation: string|null}> $authors
 * @property SubmissionStatus $status
 * @property string $locale
 * @property Carbon|null $decided_at
 * @property Carbon|null $final_submitted_at
 */
#[Fillable([
    'user_id', 'topic_id', 'number', 'title', 'abstract', 'keywords', 'authors',
    'status', 'locale', 'file_path', 'final_file_path', 'final_submitted_at',
    'decision_message', 'decided_at',
])]
class Submission extends Model
{
    protected function casts(): array
    {
        return [
            'authors' => 'array',
            'status' => SubmissionStatus::class,
            'final_submitted_at' => 'datetime',
            'decided_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }

    /**
     * The account that submitted the paper (the corresponding author).
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return BelongsTo<Topic, $this> */
    public function topic(): BelongsTo
    {
        return $this->belongsTo(Topic::class);
    }

    /** @return HasMany<Review, $this> */
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class)->orderBy('id');
    }

    /** Moves to a new status, refusing any transition the enum does not allow. */
    public function moveTo(SubmissionStatus $status): void
    {
        if (! $this->status->canMoveTo($status)) {
            throw new LogicException("Submission {$this->id} cannot go from {$this->status->value} to {$status->value}.");
        }

        $this->status = $status;
        $this->save();
    }

    /**
     * Whether the user wrote this paper: they submitted it or are listed as
     * an author. Such a user can never review it.
     */
    public function isAuthoredBy(User $user): bool
    {
        if ($this->user_id === $user->id) {
            return true;
        }

        $email = Str::lower($user->email);

        return collect($this->authors)->contains(fn (array $author) => Str::lower($author['email'] ?? '') === $email);
    }

    /** e.g. "CIMSA-2027-007.pdf": no author name, so safe for blind review. */
    public function fileName(bool $final = false): string
    {
        $base = Str::upper(Str::slug($this->conference->acronym)).'-'.str_pad((string) $this->number, 3, '0', STR_PAD_LEFT);

        return $base.($final ? '-final' : '').'.pdf';
    }
}
