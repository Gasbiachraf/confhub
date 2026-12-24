<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Models\Conference;
use App\Models\Submission;
use App\Support\Pdf\ProceedingsPdf;
use Illuminate\Support\Str;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/** Books and files made from the accepted papers. */
class ProceedingsController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        $papers = ProceedingsPdf::papers($conference)
            ->each(fn (Submission $paper) => $paper->setRelation('conference', $conference));

        return $this->page($conference, 'proceedings', [
            'accepted' => $papers->count(),
            'papers' => $papers->map(fn (Submission $paper) => [
                'id' => $paper->id,
                'number' => $paper->number,
                'title' => $paper->title,
                'pages' => $paper->final_pages,
                'state' => match (true) {
                    $paper->final_file_path === null => 'missing',
                    ProceedingsPdf::canMerge($paper) => 'ready',
                    default => 'manual',
                },
            ]),
        ]);
    }

    public function download(Conference $conference, string $document): HttpResponse
    {
        // Merging hundreds of papers takes longer than a normal page.
        set_time_limit(300);
        $name = Str::slug($conference->acronym);

        if ($document === 'finals') {
            return response()->download(ProceedingsPdf::archive($conference), "{$name}-versions-finales.zip", [
                'Content-Type' => 'application/zip',
            ])->deleteFileAfterSend();
        }

        $book = $document === 'abstracts';

        return response($book ? ProceedingsPdf::abstracts($conference) : ProceedingsPdf::proceedings($conference), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$name.($book ? '-resumes' : '-actes').'.pdf"',
        ]);
    }
}
