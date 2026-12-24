<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\ConferenceRole;
use App\Enums\ReviewMode;
use App\Models\Conference;
use App\Models\ConferenceInvitation;
use App\Models\User;
use App\Support\Invitations;
use App\Support\ReviewerImport;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * The reading committee: who can be assigned papers, the pending email
 * invitations, importing a list, and the blind mode.
 */
class ReviewersController extends EditorController
{
    public function edit(Request $request, Conference $conference): Response
    {
        $inConference = fn ($query) => $query->whereRelation('submission', 'conference_id', $conference->id);

        return $this->page($conference, 'reviewers', [
            'reviewers' => $conference->reviewers()
                ->withCount([
                    'reviews as assigned' => fn ($query) => $inConference($query)->whereNull('declined_at'),
                    'reviews as done' => fn ($query) => $inConference($query)->whereNotNull('submitted_at'),
                    'reviews as declined' => fn ($query) => $inConference($query)->whereNotNull('declined_at'),
                    'reviews as late' => fn ($query) => $inConference($query)
                        ->whereNull('submitted_at')->whereNull('declined_at')->where('due_on', '<', today()),
                ])
                ->orderBy('name')
                ->get()
                ->map(fn (User $user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'affiliation' => $user->affiliation,
                    'expertise' => $user->expertise,
                    'assigned' => $user->getAttribute('assigned'),
                    'done' => $user->getAttribute('done'),
                    'declined' => $user->getAttribute('declined'),
                    'late' => $user->getAttribute('late'),
                ]),
            'invitations' => $conference->invitations()
                ->where('role', ConferenceRole::Reviewer)
                ->whereNull('accepted_at')
                ->latest('updated_at')
                ->get()
                ->map(fn (ConferenceInvitation $invitation) => [
                    'id' => $invitation->id,
                    'email' => $invitation->email,
                    'name' => $invitation->name,
                    'sentAt' => $invitation->updated_at?->toIso8601String(),
                    'declinedAt' => $invitation->declined_at?->toIso8601String(),
                    'declineReason' => $invitation->decline_reason,
                ]),
            'reviewMode' => $conference->review_mode->value,
            // A list that was read and waits for the organiser's go-ahead.
            'import' => $request->session()->get($this->importKey($conference)),
        ]);
    }

    public function invite(Request $request, Conference $conference): RedirectResponse
    {
        $data = $request->validate(['email' => ['required', 'email', 'max:160']]);
        $existing = Invitations::account($data['email']);

        if ($existing && $conference->hasReviewer($existing)) {
            throw ValidationException::withMessages(['email' => 'Cette personne fait déjà partie du comité.']);
        }

        Invitations::send($conference, $data['email'], ConferenceRole::Reviewer, $request->user());

        return $this->done($conference, "Invitation envoyée à {$data['email']}.");
    }

    /** Reads the file and shows it back; nobody is emailed yet. */
    public function previewImport(Request $request, Conference $conference): RedirectResponse
    {
        $request->validate(
            ['file' => ['required', 'file', 'extensions:xlsx,csv,txt', 'max:2048']],
            ['file.extensions' => 'Choisissez un fichier Excel (.xlsx) ou CSV.'],
        );

        try {
            $rows = ReviewerImport::read($conference, $request->file('file'));
        } catch (Throwable $exception) {
            report($exception);

            throw ValidationException::withMessages(['file' => 'Ce fichier n’a pas pu être lu. Enregistrez-le en .xlsx ou en .csv, puis réessayez.']);
        }

        if ($rows === []) {
            throw ValidationException::withMessages(['file' => 'Ce fichier est vide.']);
        }

        $request->session()->put($this->importKey($conference), $rows);

        return to_route('admin.conferences.reviewers.edit', $conference);
    }

    public function confirmImport(Request $request, Conference $conference): RedirectResponse
    {
        $rows = array_filter(
            Arr::wrap($request->session()->pull($this->importKey($conference))),
            fn (array $row) => $row['state'] === 'ready',
        );

        foreach ($rows as $row) {
            Invitations::send(
                $conference,
                $row['email'],
                ConferenceRole::Reviewer,
                $request->user(),
                $row['name'] ?: null,
                $row['expertise'] ?: null,
            );
        }

        return $this->done($conference, trans_choice('{0} Aucune invitation à envoyer.|{1} Une invitation envoyée.|[2,*] :count invitations envoyées.', count($rows)));
    }

    public function cancelImport(Request $request, Conference $conference): RedirectResponse
    {
        $request->session()->forget($this->importKey($conference));

        return to_route('admin.conferences.reviewers.edit', $conference);
    }

    public function revoke(Conference $conference, ConferenceInvitation $invitation): RedirectResponse
    {
        // Co-organiser invitations belong to the team page and its policy.
        abort_if($invitation->role !== ConferenceRole::Reviewer, 404);
        $invitation->delete();

        return $this->done($conference, 'Invitation annulée.');
    }

    public function remove(Conference $conference, User $reviewer): RedirectResponse
    {
        $pending = $reviewer->reviews()
            ->whereNull('submitted_at')
            ->whereNull('declined_at')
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

        return $this->done($conference, "{$reviewer->name} ne fait plus partie du comité.");
    }

    public function updateMode(Request $request, Conference $conference): RedirectResponse
    {
        $conference->update($request->validate(['review_mode' => ['required', Rule::enum(ReviewMode::class)]]));

        return $this->saved($conference, 'reviewers');
    }

    private function importKey(Conference $conference): string
    {
        return "reviewer_import.{$conference->id}";
    }

    private function done(Conference $conference, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('admin.conferences.reviewers.edit', $conference);
    }
}
