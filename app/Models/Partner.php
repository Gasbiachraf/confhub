<?php

namespace App\Models;

use App\Enums\PartnerKind;
use App\Models\Concerns\OwnsPublicImage;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** An institution or sponsor shown with its logo. */
#[Fillable(['name', 'kind', 'website', 'image_path', 'position'])]
class Partner extends Model
{
    use OwnsPublicImage;

    protected function casts(): array
    {
        return [
            'kind' => PartnerKind::class,
        ];
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }
}
