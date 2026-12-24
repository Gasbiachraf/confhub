<?php

namespace App\Http\Controllers;

use App\Enums\ConferenceRole;
use App\Models\Conference;
use App\Models\ConferenceInvitation;
use App\Models\User;
use App\Notifications\ConferenceMail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Answering an emailed invitation, as a reviewer or a co-organiser. The
 * page opens without an account so that saying no takes one click. Saying
 * yes needs the account with the invited address, so a forwarded link is
 * useless to anyone else.
 */
class InvitationController extends Controller
{
    public function show(Request $request, string $token): Response|RedirectResponse
    {
        $invitation = ConferenceInvitation::findByToken($token) ?? abort(404);
        $conference = $invitation->conference->load('establishment');
        $user = $request->user();

        if (! $user) {
            // Logging in or signing up from here comes back to this page.
            redirect()->setIntendedUrl($request->url());
        } elseif ($invitation->accepted_at && $this->belongs($user, $invitation->role, $conference)) {
            return $this->home($invitation);
        }

        return Inertia::render('invitations/show', [
            'token' => $token,
            'invitation' => [
                'role' => $invitation->role->value,
                'email' => $invitation->email,
                'accepted' => $invitation->accepted_at !== null,
                'declined' => $invitation->declined_at !== null,
                'matches' => $user !== null && $this->matches($user, $invitation),
            ],
            'signedIn' => $user !== null,
            'conference' => [
                'acronym' => $conference->acronym,
                'name' => $conference->translate('name', $conference->default_locale),
                'establishment' => $conference->establishment->name,
                'startsOn' => $conference->starts_on->toDateString(),
                'endsOn' => $conference->ends_on->toDateString(),
            ],
        ]);
    }

    public function accept(Request $request, string $token): RedirectResponse
    {
        $invitation = ConferenceInvitation::findByToken($token) ?? abort(404);
        $user = $request->user();

        abort_if($invitation->accepted_at !== null, 410);
        abort_unless($this->matches($user, $invitation), 403, 'Cette invitation est destinée à une autre adresse e-mail.');

        $organiser = $invitation->role === ConferenceRole::Organiser;

        DB::transaction(function () use ($invitation, $user, $organiser) {
            $organiser ? $invitation->conference->addOrganiser($user) : $invitation->conference->addReviewer($user);
            $invitation->update(['accepted_at' => now(), 'declined_at' => null, 'decline_reason' => null]);

            // Subjects given by the organisers help matching until the
            // reviewer writes their own.
            if (blank($user->expertise) && filled($invitation->expertise)) {
                $user->update(['expertise' => $invitation->expertise]);
            }
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $organiser
                ? "Vous organisez maintenant {$invitation->conference->acronym}."
                : "Vous faites partie du comité de lecture de {$invitation->conference->acronym}.",
        ]);

        return $this->home($invitation);
    }

    public function decline(Request $request, string $token): RedirectResponse
    {
        $invitation = ConferenceInvitation::findByToken($token) ?? abort(404);
        abort_if($invitation->accepted_at !== null, 410);

        $data = $request->validate(['reason' => ['nullable', 'string', 'max:500']]);

        if ($invitation->declined_at === null) {
            $invitation->update(['declined_at' => now(), 'decline_reason' => $data['reason'] ?? null]);

            $section = $invitation->role === ConferenceRole::Organiser ? 'team' : 'reviewers';
            $invitation->inviter?->notify(new ConferenceMail(
                $invitation->conference,
                'invitation_declined',
                ['email' => $invitation->email],
                route("admin.conferences.{$section}.edit", $invitation->conference),
                message: $data['reason'] ?? null,
            ));
        }

        return to_route('invitations.show', $token);
    }

    private function home(ConferenceInvitation $invitation): RedirectResponse
    {
        return $invitation->role === ConferenceRole::Organiser
            ? to_route('admin.conferences.general.edit', $invitation->conference_id)
            : to_route('reviews.index');
    }

    private function belongs(User $user, ConferenceRole $role, Conference $conference): bool
    {
        return $role === ConferenceRole::Organiser ? $conference->isManagedBy($user) : $conference->hasReviewer($user);
    }

    private function matches(User $user, ConferenceInvitation $invitation): bool
    {
        return Str::lower($user->email) === Str::lower($invitation->email);
    }
}
