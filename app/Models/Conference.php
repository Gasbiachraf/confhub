<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Enums\ConferenceStatus;
use App\Models\Concerns\HasTranslations;
use Database\Factories\ConferenceFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'slug', 'acronym', 'name', 'tagline', 'description', 'status',
    'default_locale', 'locales',
    'starts_on', 'ends_on', 'submission_deadline', 'notification_date', 'final_version_deadline',
    'venue', 'city_name', 'city_description',
    'accent_color', 'cover_image_path', 'currency', 'contact_email',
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
            'locales' => 'array',
            'starts_on' => 'date',
            'ends_on' => 'date',
            'submission_deadline' => 'date',
            'notification_date' => 'date',
            'final_version_deadline' => 'date',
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
}
