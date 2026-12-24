<?php

namespace App\Models;

use App\Casts\Translatable;
use App\Enums\FeeCategory;
use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['category', 'amount', 'late_amount', 'second_amount', 'second_late_amount', 'description', 'position'])]
class Fee extends Model
{
    use HasTranslations;

    protected function casts(): array
    {
        return [
            'category' => FeeCategory::class,
            'description' => Translatable::class,
        ];
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }
}
