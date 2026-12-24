<?php

namespace App\Support\Pdf;

use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Submission;
use App\Notifications\ConferenceMail;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;
use ZipArchive;

/** The three things a publisher asks for: abstract book, proceedings, files. */
class ProceedingsPdf
{
    /** @return Collection<int, Submission> Accepted papers, by topic then number. */
    public static function papers(Conference $conference): Collection
    {
        return $conference->submissions()
            ->with('topic')
            ->where('status', SubmissionStatus::Accepted)
            ->orderBy('number')
            ->get()
            ->sortBy(fn (Submission $submission) => [$submission->topic->position ?? 999, $submission->number])
            ->values()
            ->toBase();
    }

    public static function abstracts(Conference $conference): string
    {
        $pdf = self::cover($conference, 'Recueil des résumés', 'Book of abstracts');
        $pdf->numbered = true;
        $topic = null;
        $pdf->AddPage();

        foreach (self::papers($conference) as $paper) {
            $name = $paper->topic?->translate('name', $conference->default_locale);

            if ($name !== null && $name !== $topic) {
                $pdf->SetTextColor(...$pdf->accent);
                $pdf->Bookmark($name);
                $pdf->paragraph($name, 14, 'B', 'L', 3);
                $topic = $name;
            }

            // Keep a title with at least the start of its abstract.
            $pdf->checkPageBreakFor(50);
            $pdf->SetTextColor(20, 20, 20);
            $pdf->Bookmark($paper->title, 1);
            $pdf->paragraph("{$paper->number}. {$paper->title}", 11, 'B', 'L', 1);
            $pdf->SetTextColor(80, 80, 80);
            $pdf->paragraph(self::authors($paper), 9, '', 'L', 2);
            $pdf->SetTextColor(30, 30, 30);
            $pdf->paragraph($paper->abstract, 9, '', 'J', 1);

            if ($paper->keywords) {
                $pdf->paragraph($paper->keywords, 8, 'I', 'L', 1);
            }

            $pdf->Ln(5);
        }

        return $pdf->content();
    }

    /**
     * Every final version in one file, with a contents page. A PDF the
     * library cannot open is replaced by a page that says so.
     */
    public static function proceedings(Conference $conference): string
    {
        $pdf = self::cover($conference, 'Actes de la conférence', 'Proceedings');
        $papers = self::papers($conference)->filter(fn (Submission $paper) => $paper->final_file_path !== null);

        foreach ($papers as $paper) {
            $failed = false;

            try {
                $count = $pdf->setSourceFile(Storage::disk('local')->path((string) $paper->final_file_path));

                for ($number = 1; $number <= $count; $number++) {
                    $page = $pdf->importPage($number);
                    $size = $pdf->getTemplateSize($page);

                    if (! is_array($size)) {
                        throw new RuntimeException('Unreadable page.');
                    }

                    $pdf->AddPage($size['orientation'], [$size['width'], $size['height']]);

                    if ($number === 1) {
                        $pdf->Bookmark($paper->title);
                    }

                    $pdf->useTemplate($page);
                }
            } catch (Throwable) {
                $failed = true;
            }

            if ($failed) {
                $pdf->AddPage('P', 'A4');
                $pdf->Bookmark($paper->title);
                $pdf->paragraph($paper->title, 14, 'B', 'L', 3);
                $pdf->paragraph(self::authors($paper), 10, '', 'L', 6);
                $pdf->paragraph("Ce PDF ne peut pas être fusionné automatiquement. Remplacez cette page par le fichier {$paper->fileName('-final')} de l’archive ZIP.", 10);
            }
        }

        if ($papers->isNotEmpty()) {
            // Contents go right after the cover, once page numbers are known.
            $pdf->addTOCPage('P', 'A4');
            $pdf->SetTextColor(...$pdf->accent);
            $pdf->paragraph('Sommaire', 16, 'B', 'L', 4);
            $pdf->SetTextColor(30, 30, 30);
            $pdf->SetFont('dejavusans', '', 9);
            $pdf->addTOC(2, 'dejavusans', '.', 'Sommaire');
            $pdf->endTOCPage();
        }

        return $pdf->content();
    }

    /**
     * Whether FPDI can open a file, so the page can warn before the download.
     * The free parser does not read PDF 1.5 compressed structures.
     */
    public static function canMerge(Submission $paper): bool
    {
        try {
            $pdf = new ConferencePdf($paper->conference);

            return $pdf->setSourceFile(Storage::disk('local')->path((string) $paper->final_file_path)) > 0;
        } catch (Throwable) {
            return false;
        }
    }

    /** Path of a temporary ZIP with every final version. */
    public static function archive(Conference $conference): string
    {
        $path = (string) tempnam(sys_get_temp_dir(), 'finals');
        $zip = new ZipArchive;
        $zip->open($path, ZipArchive::OVERWRITE);
        $list = "Numéro\tTitre\tAuteurs\tFichier\n";

        foreach (self::papers($conference) as $paper) {
            if ($paper->final_file_path && Storage::disk('local')->exists($paper->final_file_path)) {
                $paper->setRelation('conference', $conference);
                $zip->addFile(Storage::disk('local')->path($paper->final_file_path), $paper->fileName('-final'));
                $list .= "{$paper->number}\t{$paper->title}\t".self::authors($paper)."\t{$paper->fileName('-final')}\n";
            }
        }

        $zip->addFromString('liste.txt', $list);
        $zip->close();

        return $path;
    }

    private static function authors(Submission $paper): string
    {
        return collect($paper->authors)
            ->map(fn (array $author) => $author['name'].(empty($author['affiliation']) ? '' : " ({$author['affiliation']})"))
            ->join(', ');
    }

    private static function cover(Conference $conference, string $french, string $english): ConferencePdf
    {
        $title = $conference->default_locale === 'en' ? $english : $french;
        $pdf = new ConferencePdf($conference);
        $pdf->SetTitle($conference->acronym.' - '.$title);
        $pdf->AddPage();
        $pdf->SetY(80);
        $pdf->SetTextColor(...$pdf->accent);
        $pdf->paragraph($conference->acronym, 30, 'B', 'C', 6);
        $pdf->SetTextColor(30, 30, 30);
        $pdf->paragraph((string) $conference->translate('name', $conference->default_locale), 15, '', 'C', 10);
        $pdf->paragraph($title, 18, 'B', 'C', 10);
        $pdf->paragraph($conference->establishment->name, 11, '', 'C', 2);
        $pdf->paragraph(ConferenceMail::date($conference->starts_on, $conference->default_locale).' - '.ConferenceMail::date($conference->ends_on, $conference->default_locale), 11, '', 'C');

        return $pdf;
    }
}
