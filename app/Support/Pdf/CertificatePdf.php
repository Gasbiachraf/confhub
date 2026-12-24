<?php

namespace App\Support\Pdf;

use App\Enums\CertificateType;
use App\Models\Certificate;
use Illuminate\Support\Facades\Storage;

/** A landscape page with the holder's name, a signature and a QR code. */
class CertificatePdf
{
    public static function render(Certificate $certificate): string
    {
        $conference = $certificate->conference;
        $locale = $conference->default_locale;
        $text = fn (string $key, array $vars = []) => (string) trans("certificates.{$key}", $vars, $locale);
        $date = fn ($day) => $day->locale($locale)->isoFormat('LL');

        $pdf = new ConferencePdf($conference, 'L');
        $pdf->setPrintFooter(false);
        $pdf->SetAutoPageBreak(false);
        $pdf->SetTitle($text('title').' - '.$certificate->name);
        $pdf->AddPage();

        $pdf->SetLineStyle(['width' => 1.2, 'color' => $pdf->accent]);
        $pdf->Rect(10, 10, 277, 190);

        $pdf->SetY(24);
        $pdf->SetTextColor(90, 90, 90);
        $pdf->paragraph($conference->establishment->name, 12, '', 'C', 6);
        $pdf->SetTextColor(...$pdf->accent);
        $pdf->paragraph($text('title'), 30, 'B', 'C', 8);
        $pdf->SetTextColor(60, 60, 60);
        $pdf->paragraph($text('given_to'), 12, '', 'C', 3);
        $pdf->SetTextColor(20, 20, 20);
        $pdf->paragraph($certificate->name, mb_strlen($certificate->name) > 40 ? 18 : 24, 'B', 'C', 5);
        $pdf->SetTextColor(60, 60, 60);
        $pdf->paragraph($text($certificate->type->value, ['conference' => $conference->acronym]), 12, '', 'C', 2);

        if ($certificate->type === CertificateType::Author && $certificate->paper_title) {
            $pdf->paragraph($certificate->paper_title, mb_strlen($certificate->paper_title) > 120 ? 11 : 13, 'B', 'C', 2);
        }

        $pdf->paragraph((string) $conference->translate('name', $locale), 11, '', 'C', 1);
        $pdf->paragraph($text('dates', ['start' => $date($conference->starts_on), 'end' => $date($conference->ends_on)]), 11, '', 'C', 0);

        // Bottom left: the QR code. Bottom right: who signs.
        $pdf->write2DBarcode($certificate->url(), 'QRCODE,M', 20, 160, 28, 28);
        $pdf->SetXY(52, 172);
        $pdf->SetFont('dejavusans', '', 8);
        $pdf->MultiCell(110, 0, $text('verify')."\n".$certificate->url(), 0, 'L');

        if ($conference->signature_path && Storage::disk('local')->exists($conference->signature_path)) {
            $pdf->Image(Storage::disk('local')->path($conference->signature_path), 205, 152, 55, 20, '', '', '', true, 300, '', false, false, 0, 'CM');
        }

        $pdf->SetXY(195, 174);
        $pdf->SetFont('dejavusans', 'B', 11);
        $pdf->MultiCell(75, 0, (string) $conference->signatory_name, 0, 'C');
        $pdf->SetX(195);
        $pdf->SetFont('dejavusans', '', 9);
        $pdf->MultiCell(75, 0, (string) $conference->signatory_role, 0, 'C');

        return $pdf->content();
    }
}
