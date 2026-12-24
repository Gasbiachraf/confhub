<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }
}
