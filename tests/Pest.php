<?php

use App\Enums\EstablishmentRole;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/*
 * Helpers shared by the feature tests.
 */

/** A published conference with one topic, and an admin of its establishment. */
function cycleConference(array $attributes = []): array
{
    $conference = Conference::factory()->create($attributes);
    $conference->topics()->create(['name' => ['fr' => 'Données'], 'position' => 0]);
    $admin = User::factory()->create();
    $conference->establishment->addMember($admin, EstablishmentRole::Admin);

    return [$conference, $admin];
}

function paperPayload(Conference $conference, array $overrides = []): array
{
    return [
        'topic_id' => $conference->topics()->first()->id,
        'title' => 'Apprentissage profond pour la prévision de la demande',
        'abstract' => str_repeat('Un résumé suffisamment long pour être valide. ', 5),
        'keywords' => 'apprentissage, prévision, énergie',
        'originality' => true,
        'authors' => [
            ['name' => 'Salma Idrissi', 'email' => 'salma@example.com', 'affiliation' => 'FST Tanger'],
        ],
        'paper' => UploadedFile::fake()->create('paper.pdf', 200, 'application/pdf'),
        ...$overrides,
    ];
}

/** A paper already in the database, as if submitted through the form. */
function submittedPaper(Conference $conference, ?User $author = null, array $attributes = []): Submission
{
    $author ??= User::factory()->create();
    $path = "submissions/{$conference->id}/".Str::random(12).'.pdf';
    Storage::disk('local')->put($path, '%PDF-1.4 test');

    return $conference->submissions()->create([
        'user_id' => $author->id,
        'topic_id' => $conference->topics()->first()->id,
        'number' => ($conference->submissions()->max('number') ?? 0) + 1,
        'title' => 'Un article',
        'abstract' => 'Résumé',
        'authors' => [['name' => $author->name, 'email' => $author->email, 'affiliation' => null]],
        'status' => SubmissionStatus::Submitted,
        'locale' => 'fr',
        'file_path' => $path,
        ...$attributes,
    ]);
}

function reviewerOf(Conference $conference): User
{
    $reviewer = User::factory()->create();
    $conference->addReviewer($reviewer);

    return $reviewer;
}

function adminSubmissionUrl(Conference $conference, Submission $submission, string $suffix = ''): string
{
    return "/admin/conferences/{$conference->id}/submissions/{$submission->id}{$suffix}";
}

/** Everything a reviewer has to fill in. */
function reviewPayload(array $overrides = []): array
{
    return [
        'criteria' => ['originality' => 5, 'quality' => 4, 'clarity' => 4, 'significance' => 3],
        'confidence' => 4,
        'recommendation' => 'accept',
        'comments' => str_repeat('Argumenté. ', 5),
        ...$overrides,
    ];
}

/** A real PDF, for what counts or merges pages. */
function pdfContent(int $pages): string
{
    $pdf = new TCPDF;

    for ($page = 0; $page < $pages; $page++) {
        $pdf->AddPage();
    }

    return $pdf->Output('', 'S');
}

function pdfUpload(int $pages = 1, string $name = 'paper.pdf'): UploadedFile
{
    return UploadedFile::fake()->createWithContent($name, pdfContent($pages));
}
