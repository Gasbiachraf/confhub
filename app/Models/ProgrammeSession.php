<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Enums\SessionType;
use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['day', 'starts_at', 'ends_at', 'type', 'title', 'speaker', 'location', 'description', 'special_session_id'])]
class ProgrammeSession extends Model
{
    use HasTranslations;

    protected function casts(): array
    {
        return [
            'day' => 'date',
            'type' => SessionType::class,
            'title' => Translatable::class,
            'location' => Translatable::class,
            'description' => Translatable::class,
        ];
    }

    /**
     * Accepted papers presented in this session, in order.
     *
     * @return HasMany<Submission, $this>
     */
    public function papers(): HasMany
    {
        return $this->hasMany(Submission::class)->orderBy('session_position')->orderBy('number');
    }

    /**
     * The special session held in this slot, if any.
     *
     * @return BelongsTo<SpecialSession, $this>
     */
    public function specialSession(): BelongsTo
    {
        return $this->belongsTo(SpecialSession::class);
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }
}
