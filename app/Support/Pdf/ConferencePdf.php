<?php

namespace App\Support\Pdf;

use App\Models\Conference;
use setasign\Fpdi\Tcpdf\Fpdi;

/**
 * Base document for everything the platform prints: DejaVu Sans, which
 * covers French and Arabic, the conference's colour, and text direction.
 */
class ConferencePdf extends Fpdi
{
    /** @var array{int, int, int} */
    public array $accent;

    /** Printed at the bottom of our own pages, never over an author's. */
    public bool $numbered = false;

    public function __construct(public Conference $conference, string $orientation = 'P')
    {
        parent::__construct($orientation, 'mm', 'A4', true, 'UTF-8');

        [$red, $green, $blue] = sscanf($conference->accent_color, '#%02x%02x%02x');
        $this->accent = [(int) $red, (int) $green, (int) $blue];

        $this->SetCreator(config('app.name'));
        $this->setPrintHeader(false);
        $this->SetMargins(20, 20, 20);
        $this->SetAutoPageBreak(true, 20);
        // Embeds only the letters used, which keeps files small.
        $this->setFontSubsetting(true);
        $this->SetFont('dejavusans', '', 10);
    }

    public function Footer(): void
    {
        if (! $this->numbered) {
            return;
        }

        $this->SetY(-14);
        $this->SetFont('dejavusans', '', 8);
        $this->SetTextColor(110, 110, 110);
        $this->Cell(0, 6, $this->conference->acronym.'  ·  '.$this->PageNo(), 0, 0, 'C');
    }

    /** One paragraph, right to left when the text is Arabic. */
    public function paragraph(string $text, float $size = 10, string $style = '', string $align = 'L', float $after = 2): void
    {
        $arabic = preg_match('/\p{Arabic}/u', $text) === 1;
        $this->SetFont('dejavusans', $style, $size);
        $this->setRTL($arabic);
        // Without the line break, justifying also stretches the last line.
        $this->MultiCell(0, 0, $align === 'J' ? $text."\n" : $text, 0, $arabic && $align === 'L' ? 'R' : $align, false, 1);
        $this->setRTL(false);
        $this->Ln($after);
    }

    /** Starts a new page unless this much height is left (TCPDF's own is protected). */
    public function checkPageBreakFor(float $height): void
    {
        $this->checkPageBreak($height);
    }

    public function content(): string
    {
        return $this->Output('', 'S');
    }
}
