<?php

namespace App\Http\Controllers;

use App\Models\ConferenceInvitation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Joining a reading committee from the emailed link. The invitation is for
 * one email address: only the account with that address can accept it, so
 * a forwarded link is useless to anyone else.
 */
class InvitationController extends Controller
{
    public function show(Request $request, string $token): Response|RedirectResponse
    {
        $invitation = ConferenceInvitation::findByToken($token) ?? abort(404);
        $conference = $invitation->conference->load('establishment');

        if ($invitation->accepted_at && $conference->hasReviewer($request->user())) {
            return to_route('reviews.index');
        }

        return Inertia::render('invitations/show', [
            'token' => $token,
            'invitation' => [
                'email' => $invitation->email,
                'accepted' => $invitation->accepted_at !== null,
                'matches' => $this->matches($request, $invitation),
            ],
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

        abort_if($invitation->accepted_at !== null, 410);
        abort_unless($this->matches($request, $invitation), 403, 'Cette invitation est destinée à une autre adresse e-mail.');

        $invitation->conference->addReviewer($request->user());
        $invitation->update(['accepted_at' => now()]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Vous faites partie du comité de lecture de {$invitation->conference->acronym}.",
        ]);

        return to_route('reviews.index');
    }

    private function matches(Request $request, ConferenceInvitation $invitation): bool
    {
        return Str::lower($request->user()->email) === Str::lower($invitation->email);
    }
}
