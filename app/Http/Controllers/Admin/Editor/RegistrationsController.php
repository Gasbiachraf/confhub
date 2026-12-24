<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\RegistrationStatus;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Registration;
use App\Models\Submission;
use App\Notifications\ConferenceMail;
use App\Support\RegistrationPresenter;
use App\Support\Spreadsheet;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Participants. How a registration is paid is settled outside the platform
 * for now: an organiser confirms it once everything is in order.
 */
class RegistrationsController extends EditorController
{
    public function index(Request $request, Conference $conference): Response
    {
        $status = RegistrationStatus::tryFrom((string) $request->query('status'));

        return $this->page($conference, 'registrations', [
            'registrations' => $conference->registrations()
                ->with(['user', 'submission'])
                ->when($status, fn ($query) => $query->where('status', $status))
                ->orderByDesc('number')
                ->get()
                ->map(fn (Registration $registration) => RegistrationPresenter::forAdmin($registration)),
            'counts' => $conference->registrations()->toBase()
                ->selectRaw('status, count(*) as total')
                ->groupBy('status')
                ->pluck('total', 'status'),
            'status' => $status?->value,
            // Accepted papers nobody registered for yet.
            'unregistered' => $conference->submissions()
                ->where('status', SubmissionStatus::Accepted)
                ->whereDoesntHave('registrations', fn (Builder $query) => $query->whereIn('status', [RegistrationStatus::Pending, RegistrationStatus::Confirmed]))
                ->with('user')
                ->orderBy('number')
                ->get()
                ->map(fn (Submission $submission) => [
                    'id' => $submission->id,
                    'number' => $submission->number,
                    'title' => $submission->title,
                    'author' => $submission->user->name,
                ]),
            'open' => $conference->acceptsRegistrations(),
        ]);
    }

    public function update(Request $request, Conference $conference, Registration $registration): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in([RegistrationStatus::Confirmed->value, RegistrationStatus::Declined->value])],
            'message' => ['nullable', 'required_if:status,declined', 'string', 'max:1000'],
        ], ['message.required_if' => 'Expliquez la raison au participant.']);

        $status = RegistrationStatus::from($data['status']);
        $allowed = $registration->status === RegistrationStatus::Pending
            || ($registration->status === RegistrationStatus::Confirmed && $status === RegistrationStatus::Declined);

        if (! $allowed) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Cette inscription a déjà été traitée.']);

            return back();
        }

        $registration->update(['status' => $status, 'message' => $data['message'] ?? null]);
        $registration->user->notify(ConferenceMail::forParticipant(
            $status === RegistrationStatus::Confirmed ? 'registration_confirmed' : 'registration_declined',
            $registration,
            $data['message'] ?? null,
        ));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $status === RegistrationStatus::Confirmed
                ? "Inscription de {$registration->name} confirmée."
                : "Inscription de {$registration->name} refusée.",
        ]);

        return back();
    }

    /** Checked in on site, or not after all. Needed for certificates. */
    public function attendance(Conference $conference, Registration $registration): RedirectResponse
    {
        abort_if($registration->status !== RegistrationStatus::Confirmed, 404);
        $registration->update(['attended_at' => $registration->attended_at ? null : now()]);

        return back();
    }

    public function export(Conference $conference): BinaryFileResponse
    {
        return Spreadsheet::download(
            Str::slug($conference->acronym).'-inscriptions',
            [
                'N°', 'Nom', 'E-mail', 'Affiliation', 'Pays', 'Catégorie', 'Participation', 'Membre', 'Article', 'Titre',
                'Tarif', 'Réduction', 'Supplément', 'Total', 'Devise', 'Statut', 'Présence', 'Inscrit le',
            ],
            $conference->registrations()->with(['user', 'submission'])->orderBy('number')->get()->map(fn (Registration $registration) => [
                $registration->number,
                $registration->name,
                $registration->user->email,
                $registration->affiliation,
                $registration->country,
                $registration->category->label(),
                $registration->attendance->label(),
                $registration->member ? 'Oui' : 'Non',
                $registration->submission?->number,
                $registration->submission?->title,
                $registration->base_amount,
                $registration->discount_amount,
                $registration->extra_amount,
                $registration->total_amount,
                $registration->currency,
                $registration->status->label(),
                $registration->attended_at ? 'Oui' : 'Non',
                $registration->created_at?->toDateString(),
            ]),
        );
    }
}
