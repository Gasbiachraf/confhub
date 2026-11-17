<?php

namespace App\Models;

use App\Enums\CommitteeType;
use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['type', 'position'])]
class Committee extends Model
{
    use HasTranslations;

    protected function casts(): array
    {
        return [
            'type' => CommitteeType::class,
        ];
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }

    /** @return HasMany<CommitteeMember, $this> */
    public function members(): HasMany
    {
        return $this->hasMany(CommitteeMember::class)->orderBy('position');
    }
}
