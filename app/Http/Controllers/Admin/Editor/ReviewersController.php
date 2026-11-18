<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\ConferenceRole;
use App\Enums\ReviewMode;
use App\Models\Conference;
use App\Models\ConferenceInvitation;
use App\Models\User;
use App\Notifications\ReviewerInvited;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The reading committee: who can be assigned papers, the pending email
 * invitations, and the blind mode.
 */
class ReviewersController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        $inConference = fn ($query) => $query->whereRelation('submission', 'conference_id', $conference->id);

        return $this->page($conference, 'reviewers', [
            'reviewers' => $conference->reviewers()
                ->withCount([
                    'reviews as assigned' => $inConference,
                    'reviews as done' => fn ($query) => $inConference($query)->whereNotNull('submitted_at'),
                    'reviews as late' => fn ($query) => $inConference($query)->whereNull('submitted_at')->where('due_on', '<', today()),
                ])
                ->orderBy('name')
                ->get()
                ->map(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'assigned' => $user->assigned,
                    'done' => $user->done,
                    'late' => $user->late,
                ]),
            'invitations' => $conference->invitations()
                ->whereNull('accepted_at')
                ->latest('updated_at')
                ->get()
                ->map(fn (ConferenceInvitation $invitation) => [
                    'id' => $invitation->id,
                    'email' => $invitation->email,
                    'sentAt' => $invitation->updated_at?->toIso8601String(),
                ]),
            'reviewMode' => $conference->review_mode->value,
        ]);
    }

    /** Invites, or re-invites with a fresh link, one email address. */
    public function invite(Request $request, Conference $conference): RedirectResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:160']]);
        $email = Str::lower($data['email']);

        $existing = User::whereRaw('lower(email) = ?', [$email])->first();

        if ($existing && $conference->hasReviewer($existing)) {
            throw ValidationException::withMessages(['email' => 'Cette personne fait déjà partie du comité.']);
        }

        DB::transaction(function () use ($conference, $email, $request) {
            $invitation = $conference->invitations()->firstOrNew(['email' => $email]);
            $token = $invitation->issueToken();
            $invitation->fill([
                'role' => ConferenceRole::Reviewer,
                'invited_by' => $request->user()->id,
                'accepted_at' => null,
            ]);
            $invitation->updated_at = now();
            $invitation->save();

            Notification::route('mail', $email)->notify(new ReviewerInvited($invitation, $token));
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => "Invitation envoyée à {$email}."]);

        return to_route('admin.conferences.reviewers.edit', $conference);
    }

    public function revoke(Conference $conference, ConferenceInvitation $invitation): RedirectResponse
    {
        $invitation->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Invitation annulée.']);

        return to_route('admin.conferences.reviewers.edit', $conference);
    }

    public function remove(Conference $conference, User $reviewer): RedirectResponse
    {
        $pending = $reviewer->reviews()
            ->whereNull('submitted_at')
            ->whereRelation('submission', 'conference_id', $conference->id)
            ->exists();

        if ($pending) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => "{$reviewer->name} a des évaluations en cours. Retirez-le(la) d’abord de ces articles.",
            ]);

            return back();
        }

        $conference->reviewers()->detach($reviewer->id);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$reviewer->name} ne fait plus partie du comité."]);

        return to_route('admin.conferences.reviewers.edit', $conference);
    }

    public function updateMode(Request $request, Conference $conference): RedirectResponse
    {
        $data = $request->validate(['review_mode' => ['required', Rule::enum(ReviewMode::class)]]);

        $conference->update($data);

        return $this->saved($conference, 'reviewers');
    }
}
