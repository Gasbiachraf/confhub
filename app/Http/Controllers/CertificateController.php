<?php

namespace App\Http\Controllers;

use App\Models\Certificate;
use App\Support\Pdf\CertificatePdf;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Public check of a certificate, opened from its QR code. Shows what the
 * paper says, never the holder's email address.
 */
class CertificateController extends Controller
{
    public function show(string $code): Response
    {
        $certificate = $this->find($code);
        $conference = $certificate->conference;

        return Inertia::render('certificates/show', [
            'certificate' => [
                'type' => $certificate->type->value,
                'name' => $certificate->name,
                'paper' => $certificate->paper_title,
                'code' => $certificate->code,
                'issuedAt' => $certificate->created_at?->toIso8601String(),
                'valid' => $certificate->revoked_at === null,
                'pdfUrl' => $certificate->revoked_at === null ? route('certificates.pdf', $certificate->code) : null,
            ],
            'conference' => [
                'acronym' => $conference->acronym,
                'name' => $conference->translate('name', $conference->default_locale),
                'establishment' => $conference->establishment->name,
                'startsOn' => $conference->starts_on->toDateString(),
                'endsOn' => $conference->ends_on->toDateString(),
                'path' => $conference->isPublished() ? $conference->path() : null,
            ],
        ]);
    }

    public function pdf(string $code): HttpResponse
    {
        $certificate = $this->find($code);
        abort_if($certificate->revoked_at !== null, 410);

        return response(CertificatePdf::render($certificate), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="attestation-'.$certificate->code.'.pdf"',
        ]);
    }

    private function find(string $code): Certificate
    {
        return Certificate::with('conference.establishment')->where('code', $code)->firstOrFail();
    }
}
