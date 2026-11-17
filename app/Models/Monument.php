<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }
}
