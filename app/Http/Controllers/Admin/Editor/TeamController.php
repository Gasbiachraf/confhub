<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\ConferenceRole;
use App\Models\Conference;
use App\Models\ConferenceInvitation;
use App\Models\User;
use App\Support\Invitations;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Co-organisers: colleagues who run this conference without belonging to
 * the establishment. Only establishment members reach this page.
 */
class TeamController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        $person = fn (User $user) => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email];

        return $this->page($conference, 'team', [
            'members' => $conference->establishment->users()->orderBy('name')->get()->map($person),
            'organisers' => $conference->organisers()->orderBy('name')->get()->map($person),
            'invitations' => $conference->invitations()
                ->where('role', ConferenceRole::Organiser)
                ->whereNull('accepted_at')
                ->latest('updated_at')
                ->get()
                ->map(fn (ConferenceInvitation $invitation) => [
                    'id' => $invitation->id,
                    'email' => $invitation->email,
                    'sentAt' => $invitation->updated_at?->toIso8601String(),
                    'declinedAt' => $invitation->declined_at?->toIso8601String(),
                    'declineReason' => $invitation->decline_reason,
                ]),
        ]);
    }

    public function invite(Request $request, Conference $conference): RedirectResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:160']]);
        $existing = Invitations::account($data['email']);

        if ($existing && $conference->isManagedBy($existing)) {
            throw ValidationException::withMessages(['email' => 'Cette personne organise déjà la conférence.']);
        }

        Invitations::send($conference, $data['email'], ConferenceRole::Organiser, $request->user());

        return $this->done($conference, "Invitation envoyée à {$data['email']}.");
    }

    public function revoke(Conference $conference, ConferenceInvitation $invitation): RedirectResponse
    {
        abort_if($invitation->role !== ConferenceRole::Organiser, 404);
        $invitation->delete();

        return $this->done($conference, 'Invitation annulée.');
    }

    public function remove(Conference $conference, User $organiser): RedirectResponse
    {
        $conference->organisers()->detach($organiser->id);

        return $this->done($conference, "{$organiser->name} n’a plus accès à la conférence.");
    }

    private function done(Conference $conference, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('admin.conferences.team.edit', $conference);
    }
}
