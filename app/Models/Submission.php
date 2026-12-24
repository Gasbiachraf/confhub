<?php

namespace App\Models;

use App\Enums\CopyrightStatus;
use App\Enums\PresentationType;
use App\Enums\SubmissionStatus;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use LogicException;

/**
 * @property int $id
 * @property int $conference_id
 * @property int $user_id
 * @property int $number
 * @property list<array{name: string, email: string, affiliation: string|null, corresponding?: bool}> $authors
 * @property string|null $file_path
 * @property int $round
 * @property PresentationType|null $presentation
 * @property list<string>|null $tags
 * @property CopyrightStatus|null $copyright_status
 * @property CarbonImmutable|null $copyright_submitted_at
 * @property SubmissionStatus $status
 * @property string $locale
 * @property CarbonImmutable|null $decided_at
 * @property CarbonImmutable|null $final_submitted_at
 */
#[Fillable([
    'user_id', 'topic_id', 'number', 'title', 'abstract', 'keywords', 'authors',
    'status', 'locale', 'file_path', 'final_file_path', 'final_submitted_at',
    'decision_message', 'decided_at', 'pages', 'final_pages', 'special_session_id', 'presentation',
    'originality_accepted_at', 'tags', 'round', 'final_reminders', 'copyright_status', 'copyright_path',
    'copyright_note', 'copyright_submitted_at', 'programme_session_id', 'session_position',
])]
class Submission extends Model
{
    protected $attributes = ['round' => 1, 'final_reminders' => 0];

    protected function casts(): array
    {
        return [
            'authors' => 'array',
            'status' => SubmissionStatus::class,
            'final_submitted_at' => 'datetime',
            'decided_at' => 'datetime',
            'originality_accepted_at' => 'datetime',
            'copyright_submitted_at' => 'datetime',
            'copyright_status' => CopyrightStatus::class,
            'presentation' => PresentationType::class,
            'tags' => 'array',
        ];
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }

    /**
     * The account that submitted the paper.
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

    /** @return Collection<int, Review> The reviews of the current round. */
    public function currentReviews(): Collection
    {
        return $this->reviews->where('round', $this->round)->values();
    }

    /** @return BelongsTo<SpecialSession, $this> */
    public function specialSession(): BelongsTo
    {
        return $this->belongsTo(SpecialSession::class);
    }

    /** @return BelongsTo<ProgrammeSession, $this> */
    public function programmeSession(): BelongsTo
    {
        return $this->belongsTo(ProgrammeSession::class);
    }

    /** @return HasMany<SubmissionAnnex, $this> */
    public function annexes(): HasMany
    {
        return $this->hasMany(SubmissionAnnex::class)->orderBy('id');
    }

    /** @return HasMany<Revision, $this> */
    public function revisions(): HasMany
    {
        return $this->hasMany(Revision::class)->orderBy('round');
    }

    /** The changes the author still has to send, if any. */
    public function openRevision(): ?Revision
    {
        return $this->revisions->first(fn (Revision $revision) => $revision->submitted_at === null);
    }

    /** @return HasMany<Registration, $this> */
    public function registrations(): HasMany
    {
        return $this->hasMany(Registration::class);
    }

    /**
     * Address to copy on the author's emails: the corresponding author, when
     * they are not the person who submitted the paper.
     */
    public function copyTo(): ?string
    {
        $email = collect($this->authors)->firstWhere('corresponding', true)['email'] ?? null;

        return $email && Str::lower($email) !== Str::lower($this->user->email) ? $email : null;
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

        return collect($this->authors)->contains(fn (array $author) => Str::lower($author['email']) === $email);
    }

    /** e.g. "CIMSA-2027-007.pdf": no author name, so safe for blind review. */
    public function fileName(string $suffix = '', string $extension = 'pdf'): string
    {
        $base = Str::upper(Str::slug($this->conference->acronym)).'-'.str_pad((string) $this->number, 3, '0', STR_PAD_LEFT);

        return $base.$suffix.'.'.$extension;
    }
}
