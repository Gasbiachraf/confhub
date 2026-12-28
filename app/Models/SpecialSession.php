<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A themed call inside the call for papers, run by its own chair. */
#[Fillable(['title', 'description', 'chair', 'chair_affiliation', 'contact_email', 'position'])]
class SpecialSession extends Model
{
    use HasTranslations;

    protected function casts(): array
    {
        return [
            'title' => Translatable::class,
            'description' => Translatable::class,
        ];
    }

    /**
     * When it takes place in the programme.
     *
     * @return HasMany<ProgrammeSession, $this>
     */
    public function slots(): HasMany
    {
        return $this->hasMany(ProgrammeSession::class)->orderBy('day')->orderBy('starts_at');
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }
}
