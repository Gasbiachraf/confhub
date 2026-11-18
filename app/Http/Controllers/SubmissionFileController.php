<?php

namespace App\Http\Controllers;

use App\Models\Submission;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Papers live on the private disk; this is the only way to read one. The
 * "view" policy lets through the author, the organisers and the assigned
 * reviewers, and answers 404 to everyone else.
 */
class SubmissionFileController extends Controller
{
    public function __invoke(Submission $submission, string $version): StreamedResponse
    {
        Gate::authorize('view', $submission);

        $final = $version === 'final';
        $path = $final ? $submission->final_file_path : $submission->file_path;

        abort_if($path === null || ! Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->response($path, $submission->fileName($final), [
            'Content-Type' => 'application/pdf',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
