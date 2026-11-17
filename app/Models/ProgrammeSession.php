<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Enums\SessionType;
use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['day', 'starts_at', 'ends_at', 'type', 'title', 'speaker', 'location', 'description'])]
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

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }
}
