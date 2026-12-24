<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\CertificateType;
use App\Models\Certificate;
use App\Models\Conference;
use App\Support\CertificateIssuer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** Issuing, sending again and revoking certificates. */
class CertificatesController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        $issued = $conference->certificates()->latest('id')->get();

        return $this->page($conference, 'certificates', [
            'signatory' => [
                'signatory_name' => $conference->signatory_name,
                'signatory_role' => $conference->signatory_role,
            ],
            'hasSignature' => $conference->signature_path !== null,
            'types' => collect(CertificateType::cases())->map(fn (CertificateType $type) => [
                'value' => $type->value,
                'issued' => $issued->where('type', $type)->count(),
                'missing' => CertificateIssuer::missing($conference, $type)->count(),
            ]),
            'certificates' => $issued->map(fn (Certificate $certificate) => [
                'id' => $certificate->id,
                'type' => $certificate->type->value,
                'name' => $certificate->name,
                'email' => $certificate->email,
                'paper' => $certificate->paper_title,
                'url' => $certificate->url(),
                'sentAt' => $certificate->sent_at?->toIso8601String(),
                'revoked' => $certificate->revoked_at !== null,
            ]),
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $conference->update($request->validate([
            'signatory_name' => ['nullable', 'string', 'max:160'],
            'signatory_role' => ['nullable', 'string', 'max:160'],
        ]));

        return $this->saved($conference, 'certificates');
    }

    public function issue(Request $request, Conference $conference): RedirectResponse
    {
        $data = $request->validate(['type' => ['required', Rule::enum(CertificateType::class)]]);
        $count = CertificateIssuer::issue($conference, CertificateType::from($data['type']));

        return $this->done($conference, trans_choice('{0} Tout le monde a déjà son attestation.|{1} Une attestation créée et envoyée.|[2,*] :count attestations créées et envoyées.', $count));
    }

    public function resend(Conference $conference, Certificate $certificate): RedirectResponse
    {
        abort_if($certificate->revoked_at !== null, 404);
        CertificateIssuer::send($certificate->setRelation('conference', $conference));

        return $this->done($conference, "Attestation renvoyée à {$certificate->email}.");
    }

    /** Revokes a certificate, or makes a revoked one valid again. */
    public function toggle(Conference $conference, Certificate $certificate): RedirectResponse
    {
        $certificate->update(['revoked_at' => $certificate->revoked_at ? null : now()]);

        return $this->done($conference, $certificate->revoked_at ? 'Attestation révoquée.' : 'Attestation de nouveau valide.');
    }

    private function done(Conference $conference, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('admin.conferences.certificates.edit', $conference);
    }
}
