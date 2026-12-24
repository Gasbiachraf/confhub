<?php

namespace App\Support;

use App\Enums\ConferenceRole;
use App\Models\Conference;
use App\Models\User;
use App\Notifications\InvitationSent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

/** Invites people to a conference by email, as reviewers or co-organisers. */
class Invitations
{
    /** Invites, or re-invites with a fresh link, one email address. */
    public static function send(
        Conference $conference,
        string $email,
        ConferenceRole $role,
        User $inviter,
        ?string $name = null,
        ?string $expertise = null,
    ): void {
        DB::transaction(function () use ($conference, $email, $role, $inviter, $name, $expertise) {
            $invitation = $conference->invitations()->firstOrNew(['email' => Str::lower($email), 'role' => $role]);
            $token = $invitation->issueToken();
            $invitation->fill([
                'invited_by' => $inviter->id,
                'name' => $name ?? $invitation->name,
                'expertise' => $expertise ?? $invitation->expertise,
                'accepted_at' => null,
                'declined_at' => null,
                'decline_reason' => null,
            ]);
            $invitation->updated_at = now();
            $invitation->save();

            Notification::route('mail', $invitation->email)->notify(new InvitationSent($invitation, $token));
        });
    }

    public static function account(string $email): ?User
    {
        return User::whereRaw('lower(email) = ?', [Str::lower($email)])->first();
    }
}
