<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

#[Fillable(['name', 'description', 'image_path', 'position'])]
class Monument extends Model
{
    use HasTranslations;

    protected function casts(): array
    {
        return [
            'name' => Translatable::class,
            'description' => Translatable::class,
        ];
    }

    protected static function booted(): void
    {
        // Removing a monument from the list removes its photo too.
        static::deleted(function (Monument $monument) {
            if ($monument->image_path && ! str_starts_with($monument->image_path, 'http')) {
                Storage::disk('public')->delete($monument->image_path);
            }
        });
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }
}
