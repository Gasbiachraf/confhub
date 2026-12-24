<?php

namespace App\Models;

use App\Enums\ConferenceRole;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property int $conference_id
 * @property string $email
 * @property ConferenceRole $role
 * @property Carbon|null $accepted_at
 * @property Carbon|null $declined_at
 */
#[Fillable(['email', 'role', 'name', 'expertise', 'token_hash', 'invited_by', 'accepted_at', 'declined_at', 'decline_reason'])]
#[Hidden(['token_hash'])]
class ConferenceInvitation extends Model
{
    protected function casts(): array
    {
        return [
            'role' => ConferenceRole::class,
            'accepted_at' => 'datetime',
            'declined_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Conference, $this> */
    public function conference(): BelongsTo
    {
        return $this->belongsTo(Conference::class);
    }

    /** @return BelongsTo<User, $this> */
    public function inviter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'invited_by');
    }

    /**
     * A fresh secret for the invitation link. Returns the plain token, which
     * only ever travels in the email; the database keeps its hash, so a
     * leaked database does not leak working links.
     */
    public function issueToken(): string
    {
        $token = Str::random(48);
        $this->token_hash = self::hash($token);

        return $token;
    }

    public static function hash(string $token): string
    {
        return hash('sha256', $token);
    }

    public static function findByToken(string $token): ?self
    {
        return self::where('token_hash', self::hash($token))->first();
    }
}
