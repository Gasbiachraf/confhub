<?php

namespace App\Models;

use App\Enums\MailAudience;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** The record of one bulk email: who sent what to which audience. */
#[Fillable(['user_id', 'audience', 'subject', 'body', 'recipients'])]
class BulkEmail extends Model
{
    protected function casts(): array
    {
        return [
            'audience' => MailAudience::class,
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
