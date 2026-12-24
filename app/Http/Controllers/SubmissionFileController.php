<?php

namespace App\Http\Controllers;

use App\Enums\ReviewMode;
use App\Models\Submission;
use App\Models\SubmissionAnnex;
use App\Support\PrivateFile;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Papers live on the private disk; this is the only way to read one. The
 * policy lets through the author, the organisers and the assigned
 * reviewers, and answers 404 to everyone else.
 */
class SubmissionFileController extends Controller
{
    public function __invoke(Submission $submission, string $version): StreamedResponse
    {
        // The copyright form always names the authors, and so does the
        // final version, which must stay hidden in double blind.
        $signed = $version === 'copyright'
            || ($version === 'final' && $submission->conference->review_mode === ReviewMode::DoubleBlind);

        Gate::authorize($signed ? 'viewSigned' : 'view', $submission);

        // "v1" is the paper as it was reviewed in the first round.
        $path = match ($version) {
            'paper' => $submission->file_path,
            'final' => $submission->final_file_path,
            'copyright' => $submission->copyright_path,
            default => $submission->revisions()->where('round', (int) substr($version, 1))->value('previous_file_path'),
        };

        return PrivateFile::show($path, $submission->fileName($version === 'paper' ? '' : '-'.$version));
    }

    public function annex(Request $request, Submission $submission, SubmissionAnnex $annex): StreamedResponse
    {
        Gate::authorize('view', $submission);

        // The original name could identify an author, so reviewers get a number.
        $position = $submission->annexes()->where('id', '<=', $annex->id)->count();
        $name = $request->user()->can('viewSigned', $submission)
            ? $annex->name
            : $submission->fileName('-annexe-'.$position, $annex->extension());

        return PrivateFile::download($annex->path, $name);
    }
}
