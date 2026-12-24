<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Enums\ConferenceRole;
use App\Enums\ConferenceStatus;
use App\Enums\Publisher;
use App\Enums\ReviewMode;
use App\Models\Concerns\HasTranslations;
use Database\Factories\ConferenceFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'slug', 'acronym', 'name', 'tagline', 'description', 'status',
    'default_locale', 'locales',
    'starts_on', 'ends_on', 'submission_deadline', 'notification_date', 'final_version_deadline',
    'venue', 'city_name', 'city_description',
    'accent_color', 'cover_image_path', 'currency', 'contact_email',
    'review_mode',
    'abstract_deadline', 'min_pages', 'max_pages', 'guidelines', 'template_path', 'template_name',
    'copyright_required', 'copyright_publisher', 'copyright_title', 'copyright_record',
    'copyright_form_path', 'copyright_form_name',
    'registration_open', 'registration_closes_on', 'registration_note', 'offers_online', 'early_until',
    'second_currency', 'member_organisation', 'member_discount', 'in_person_extra', 'second_in_person_extra',
    'signatory_name', 'signatory_role', 'signature_path',
])]
class Conference extends Model
{
    /** @use HasFactory<ConferenceFactory> */
    use HasFactory, HasTranslations;

    protected function casts(): array
    {
        return [
            'name' => Translatable::class,
            'tagline' => Translatable::class,
            'description' => Translatable::class,
            'venue' => Translatable::class,
            'city_name' => Translatable::class,
            'city_description' => Translatable::class,
            'status' => ConferenceStatus::class,
            'review_mode' => ReviewMode::class,
            'locales' => 'array',
            'starts_on' => 'date',
            'ends_on' => 'date',
            'submission_deadline' => 'date',
            'notification_date' => 'date',
            'final_version_deadline' => 'date',
            'abstract_deadline' => 'date',
            'guidelines' => Translatable::class,
            'copyright_required' => 'boolean',
            'copyright_publisher' => Publisher::class,
            'registration_open' => 'boolean',
            'registration_closes_on' => 'date',
            'registration_note' => Translatable::class,
            'offers_online' => 'boolean',
            'early_until' => 'date',
        ];
    }

    public function isPublished(): bool
    {
        return $this->status === ConferenceStatus::Published;
    }

    /** Path of the public site, e.g. "/fst-demo/cimsa-2027". */
    public function path(): string
    {
        return '/'.$this->establishment->slug.'/'.$this->slug;
    }

    /** @return BelongsTo<Establishment, $this> */
    public function establishment(): BelongsTo
    {
        return $this->belongsTo(Establishment::class);
    }

    /** @return HasMany<Fee, $this> */
    public function fees(): HasMany
    {
        return $this->hasMany(Fee::class)->orderBy('position');
    }

    /** @return HasMany<Topic, $this> */
    public function topics(): HasMany
    {
        return $this->hasMany(Topic::class)->orderBy('position');
    }

    /** @return HasMany<Committee, $this> */
    public function committees(): HasMany
    {
        return $this->hasMany(Committee::class)->orderBy('position');
    }

    /** @return HasMany<ProgrammeSession, $this> */
    public function sessions(): HasMany
    {
        return $this->hasMany(ProgrammeSession::class)->orderBy('day')->orderBy('starts_at');
    }

    /** @return HasMany<Monument, $this> */
    public function monuments(): HasMany
    {
        return $this->hasMany(Monument::class)->orderBy('position');
    }

    /** @return HasMany<Submission, $this> */
    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class);
    }

    /**
     * Members of the reading committee, the only users papers can be
     * assigned to.
     *
     * @return BelongsToMany<User, $this>
     */
    public function reviewers(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->withPivot('role')
            ->withTimestamps()
            ->wherePivot('role', ConferenceRole::Reviewer->value);
    }

    /** @return HasMany<Speaker, $this> */
    public function speakers(): HasMany
    {
        return $this->hasMany(Speaker::class)->orderBy('position');
    }

    /** @return HasMany<Partner, $this> */
    public function partners(): HasMany
    {
        return $this->hasMany(Partner::class)->orderBy('position');
    }

    /** @return HasMany<SpecialSession, $this> */
    public function specialSessions(): HasMany
    {
        return $this->hasMany(SpecialSession::class)->orderBy('position');
    }

    /** @return HasMany<Registration, $this> */
    public function registrations(): HasMany
    {
        return $this->hasMany(Registration::class);
    }

    /** @return HasMany<Certificate, $this> */
    public function certificates(): HasMany
    {
        return $this->hasMany(Certificate::class);
    }

    /** @return HasMany<EmailTemplate, $this> */
    public function emailTemplates(): HasMany
    {
        return $this->hasMany(EmailTemplate::class)->orderBy('name');
    }

    /** @return HasMany<BulkEmail, $this> */
    public function bulkEmails(): HasMany
    {
        return $this->hasMany(BulkEmail::class)->latest('id');
    }

    /**
     * Colleagues invited to manage this conference only.
     *
     * @return BelongsToMany<User, $this>
     */
    public function organisers(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->withPivot('role')
            ->withTimestamps()
            ->wherePivot('role', ConferenceRole::Organiser->value);
    }

    public function addOrganiser(User $user): void
    {
        $this->organisers()->syncWithoutDetaching([$user->id => ['role' => ConferenceRole::Organiser->value]]);
    }

    /** Whether the user runs this conference: establishment member or co-organiser. */
    public function isManagedBy(User $user): bool
    {
        return $this->establishment->hasMember($user)
            || $this->organisers()->whereKey($user->id)->exists();
    }

    /** @return HasMany<ConferenceInvitation, $this> */
    public function invitations(): HasMany
    {
        return $this->hasMany(ConferenceInvitation::class);
    }

    public function addReviewer(User $user): void
    {
        $this->reviewers()->syncWithoutDetaching([$user->id => ['role' => ConferenceRole::Reviewer->value]]);
    }

    public function hasReviewer(User $user): bool
    {
        return $this->reviewers()->whereKey($user->id)->exists();
    }

    /**
     * New papers are accepted from publication until the end of the deadline
     * day. With an abstract deadline, a paper must be registered by then;
     * its PDF can follow until the submission deadline.
     */
    public function acceptsSubmissions(): bool
    {
        return $this->isPublished() && today()->lte($this->abstract_deadline ?? $this->submission_deadline);
    }

    /** Authors can change what they sent until the submission deadline. */
    public function acceptsEdits(): bool
    {
        return $this->isPublished() && today()->lte($this->submission_deadline);
    }

    public function acceptsFinalVersions(): bool
    {
        return today()->lte($this->final_version_deadline);
    }

    public function acceptsRegistrations(): bool
    {
        return $this->isPublished()
            && $this->registration_open
            && today()->lte($this->registration_closes_on ?? $this->ends_on);
    }
}
