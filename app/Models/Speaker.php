<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Models\Concerns\HasTranslations;
use App\Models\Concerns\OwnsPublicImage;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** An invited (keynote) speaker. */
#[Fillable(['name', 'affiliation', 'country', 'talk_title', 'bio', 'image_path', 'position'])]
class Speaker extends Model
{
    use HasTranslations, OwnsPublicImage;

    protected function casts(): array
    {
        return [
            'talk_title' => Translatable::class,
            'bio' => Translatable::class,
        ];
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }
}
