<?php

use App\Enums\CopyrightStatus;
use App\Enums\ReviewMode;
use App\Enums\RevisionKind;
use App\Enums\SubmissionStatus;
use App\Models\Submission;
use App\Models\User;
use App\Notifications\ConferenceMail;
use App\Notifications\DecisionMade;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(function () {
    Storage::fake('local');
    Notification::fake();
    $this->travelTo('2026-12-01');
});

describe('what a paper must contain', function () {
    test('a rule that is broken stops the submission', function (array $overrides, string $field) {
        [$conference] = cycleConference();

        $this->actingAs(User::factory()->create())
            ->post($conference->path().'/submissions', paperPayload($conference, $overrides))
            ->assertSessionHasErrors($field);

        expect(Submission::count())->toBe(0);
    })->with([
        'no keywords' => [['keywords' => ''], 'keywords'],
        'two keywords' => [['keywords' => 'un, deux'], 'keywords'],
        'six keywords' => [['keywords' => 'a, b, c, d, e, f'], 'keywords'],
        'short abstract' => [['abstract' => 'Trop court.'], 'abstract'],
        'originality not confirmed' => [['originality' => false], 'originality'],
        'corresponding author not in the list' => [['corresponding' => 3], 'corresponding'],
        'executable annex' => [fn () => ['annexes' => [UploadedFile::fake()->create('tool.exe', 10, 'application/x-msdownload')]], 'annexes.0'],
        'executable renamed to PDF' => [fn () => ['annexes' => [UploadedFile::fake()->create('tool.pdf', 10, 'application/x-msdownload')]], 'annexes.0'],
        'too many annexes' => [fn () => ['annexes' => array_fill(0, 6, UploadedFile::fake()->create('a.csv', 1, 'text/csv'))], 'annexes'],
    ]);

    test('the page limit is checked on the real file', function (int $pages, bool $accepted) {
        [$conference] = cycleConference(['min_pages' => 2, 'max_pages' => 4]);

        $this->actingAs(User::factory()->create())
            ->post($conference->path().'/submissions', paperPayload($conference, ['paper' => pdfUpload($pages)]));

        expect(Submission::count())->toBe($accepted ? 1 : 0)
            ->and(Submission::first()?->pages)->toBe($accepted ? $pages : null);
    })->with([[1, false], [2, true], [4, true], [5, false]]);

    test('the same paper cannot be sent twice', function () {
        [$conference] = cycleConference();
        $author = User::factory()->create();
        submittedPaper($conference, $author, ['title' => 'Détection d’anomalies']);

        $this->actingAs($author)
            ->post($conference->path().'/submissions', paperPayload($conference, ['title' => 'DETECTION D\'ANOMALIES ']))
            ->assertSessionHasErrors('title');

        // Someone else's identical title is accepted, and flagged to organisers.
        $this->actingAs(User::factory()->create())
            ->post($conference->path().'/submissions', paperPayload($conference, ['title' => 'Détection d’anomalies']))
            ->assertSessionHasNoErrors();

        $this->actingAs($conference->establishment->users()->first())
            ->get("/admin/conferences/{$conference->id}/submissions")
            ->assertInertia(fn (Assert $page) => $page->where('submissions.0.copyOf', [1])->where('submissions.1.copyOf', [2]));
    });

    test('annexes and choices are saved with the paper', function () {
        [$conference] = cycleConference();
        $session = $conference->specialSessions()->create(['title' => ['fr' => 'Spéciale']]);

        $this->actingAs(User::factory()->create())->post($conference->path().'/submissions', paperPayload($conference, [
            'special_session_id' => $session->id,
            'presentation' => 'poster',
            'authors' => [
                ['name' => 'A', 'email' => 'a@example.com'],
                ['name' => 'B', 'email' => 'b@example.com'],
            ],
            'corresponding' => 1,
            'annexes' => [UploadedFile::fake()->create('données.csv', 1, 'text/csv')],
        ]))->assertSessionHasNoErrors();

        $paper = Submission::sole();
        expect($paper->special_session_id)->toBe($session->id)
            ->and($paper->presentation->value)->toBe('poster')
            ->and($paper->originality_accepted_at)->not->toBeNull()
            ->and(collect($paper->authors)->firstWhere('corresponding', true)['email'])->toBe('b@example.com')
            ->and($paper->annexes()->sole()->name)->toBe('données.csv');
        Storage::disk('local')->assertExists($paper->annexes()->sole()->path);
    });
});

describe('before the deadline', function () {
    test('an author corrects a paper and replaces its file', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference);
        $old = $paper->file_path;
        $url = $conference->path()."/submissions/{$paper->id}";

        $this->actingAs($paper->user)->get("{$url}/edit")
            ->assertInertia(fn (Assert $page) => $page->component('conference/submit')->where('paper.id', $paper->id));
        $this->actingAs($paper->user)
            ->post($url, paperPayload($conference, ['title' => 'Titre corrigé', 'paper' => pdfUpload(3)]))
            ->assertRedirect($url);

        $paper->refresh();
        expect($paper->title)->toBe('Titre corrigé')->and($paper->pages)->toBe(3)->and($paper->number)->toBe(1);
        Storage::disk('local')->assertMissing($old);
        Storage::disk('local')->assertExists($paper->file_path);
    });

    test('the PDF is kept when no new one is sent, and annexes can be removed', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference);
        Storage::disk('local')->put('annex.csv', 'x');
        $annex = $paper->annexes()->create(['name' => 'a.csv', 'path' => 'annex.csv', 'size' => 1]);
        $payload = paperPayload($conference, ['remove_annexes' => [$annex->id]]);
        unset($payload['paper'], $payload['originality']);

        $this->actingAs($paper->user)->post($conference->path()."/submissions/{$paper->id}", $payload)->assertSessionHasNoErrors();

        expect($paper->fresh()->file_path)->toBe($paper->file_path)->and($paper->annexes()->count())->toBe(0);
        Storage::disk('local')->assertMissing('annex.csv');
    });

    test('nothing can be corrected after the deadline or once reviews started', function (string $day, SubmissionStatus $status) {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => $status]);
        $this->travelTo($day);

        $this->actingAs($paper->user)
            ->post($conference->path()."/submissions/{$paper->id}", paperPayload($conference, ['title' => 'Trop tard']))
            ->assertForbidden();

        expect($paper->fresh()->title)->toBe('Un article');
    })->with([
        'after the deadline' => ['2027-02-01', SubmissionStatus::Submitted],
        'in review' => ['2026-12-01', SubmissionStatus::UnderReview],
    ]);

    test('another author cannot open or change a paper', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference);
        $other = User::factory()->create();

        $this->actingAs($other)->get($conference->path()."/submissions/{$paper->id}/edit")->assertNotFound();
        $this->actingAs($other)->post($conference->path()."/submissions/{$paper->id}", paperPayload($conference))->assertNotFound();
    });
});

describe('abstract deadline', function () {
    test('the abstract comes first and the PDF until the paper deadline', function () {
        [$conference, $admin] = cycleConference(['abstract_deadline' => '2027-01-10']);
        $author = User::factory()->create();
        $payload = paperPayload($conference);
        unset($payload['paper']);

        $this->actingAs($author)->post($conference->path().'/submissions', $payload)->assertSessionHasNoErrors();
        $paper = Submission::sole();
        expect($paper->file_path)->toBeNull();

        // No PDF, nothing to review.
        $this->actingAs($admin)
            ->post(adminSubmissionUrl($conference, $paper, '/reviews'), ['user_id' => reviewerOf($conference)->id, 'due_on' => '2027-03-01'])
            ->assertSessionHasErrors('user_id');

        $this->travelTo('2027-01-20');
        $this->actingAs(User::factory()->create())->post($conference->path().'/submissions', paperPayload($conference));
        expect(Submission::count())->toBe(1);

        $this->actingAs($author)->post($conference->path()."/submissions/{$paper->id}", paperPayload($conference))->assertSessionHasNoErrors();
        expect($paper->fresh()->file_path)->not->toBeNull();
    });
});

describe('revisions', function () {
    test('a major revision goes back to the same reviewers in a new round', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview]);
        $first = $paper->file_path;
        $reviewer = reviewerOf($conference);
        $review = $paper->reviews()->create(['user_id' => $reviewer->id, 'due_on' => '2027-03-01']);
        $this->actingAs($reviewer)->put("/reviews/{$review->id}", reviewPayload(['recommendation' => 'major_revision']))->assertSessionHasNoErrors();

        $this->actingAs($admin)
            ->post(adminSubmissionUrl($conference, $paper, '/decision'), ['decision' => 'major', 'message' => 'À revoir', 'due_on' => '2027-02-15'])
            ->assertSessionHasNoErrors();
        expect($paper->fresh()->status)->toBe(SubmissionStatus::RevisionRequested);
        Notification::assertSentTo($paper->user, DecisionMade::class);

        // The author can read the reviews, and the round is closed for reviewers.
        $this->actingAs($paper->user)->get($conference->path()."/submissions/{$paper->id}")
            ->assertInertia(fn (Assert $page) => $page->where('can.revise', true)->has('submission.reviews', 1));
        $this->actingAs($reviewer)->put("/reviews/{$review->id}", reviewPayload())->assertForbidden();

        $this->actingAs($paper->user)->post($conference->path()."/submissions/{$paper->id}/revision", [
            'paper' => pdfUpload(2),
            'response' => 'Nous avons ajouté un second jeu de données.',
        ])->assertSessionHasNoErrors();

        $paper->refresh();
        expect($paper->status)->toBe(SubmissionStatus::UnderReview)
            ->and($paper->round)->toBe(2)
            ->and($paper->revisions()->sole()->previous_file_path)->toBe($first)
            ->and($paper->reviews()->where('round', 2)->sole()->user_id)->toBe($reviewer->id);
        Storage::disk('local')->assertExists($first);
        Notification::assertSentTo($reviewer, ConferenceMail::class, fn (ConferenceMail $mail) => $mail->key === 'review_round');

        $this->actingAs($reviewer)->get('/reviews/'.$paper->reviews()->where('round', 2)->value('id'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('canEdit', true)
                ->where('paper.revisions.0.response', 'Nous avons ajouté un second jeu de données.'));
        $this->actingAs($reviewer)->get("/files/submissions/{$paper->id}/v1")->assertOk();
    });

    test('a minor revision is checked by the organisers alone', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::RevisionRequested]);
        $paper->reviews()->create(['user_id' => reviewerOf($conference)->id, 'due_on' => '2027-03-01', 'submitted_at' => now(), 'score' => 4]);
        $paper->revisions()->create(['round' => 1, 'kind' => RevisionKind::Minor, 'due_on' => '2027-02-15']);

        $this->actingAs($paper->user)->post($conference->path()."/submissions/{$paper->id}/revision", [
            'paper' => pdfUpload(), 'response' => 'Les coquilles sont corrigées.',
        ])->assertSessionHasNoErrors();

        expect($paper->fresh()->round)->toBe(2)->and($paper->reviews()->where('round', 2)->count())->toBe(0);
    });

    test('a late revision is refused until the organisers give more time', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::RevisionRequested]);
        $paper->revisions()->create(['round' => 1, 'kind' => RevisionKind::Minor, 'due_on' => '2027-02-15']);
        $this->travelTo('2027-02-16');
        $send = fn () => $this->actingAs($paper->user)->post($conference->path()."/submissions/{$paper->id}/revision", [
            'paper' => pdfUpload(), 'response' => 'Les coquilles sont corrigées.',
        ]);

        $send();
        expect($paper->fresh()->round)->toBe(1);

        $this->actingAs($admin)->put(adminSubmissionUrl($conference, $paper, '/revision'), ['due_on' => '2027-02-20'])->assertSessionHasNoErrors();
        $send();
        expect($paper->fresh()->round)->toBe(2);
    });

    test('a revision needs a review started and a date', function () {
        [$conference, $admin] = cycleConference();
        $fresh = submittedPaper($conference);
        $reviewed = submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview]);

        $this->actingAs($admin)->post(adminSubmissionUrl($conference, $fresh, '/decision'), ['decision' => 'minor', 'due_on' => '2027-02-15'])
            ->assertSessionHasErrors('decision');
        $this->actingAs($admin)->post(adminSubmissionUrl($conference, $reviewed, '/decision'), ['decision' => 'minor'])
            ->assertSessionHasErrors('due_on');
    });
});

describe('after acceptance', function () {
    test('the final version is refused after its deadline', function (string $day, bool $accepted) {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted]);
        $this->travelTo($day);

        $this->actingAs($paper->user)->post($conference->path()."/submissions/{$paper->id}/final", ['paper' => pdfUpload(2)]);

        expect($paper->fresh()->final_file_path !== null)->toBe($accepted);
    })->with([
        'on the last day' => ['2027-04-10 23:00', true],
        'the day after' => ['2027-04-11 00:01', false],
    ]);

    test('the copyright form is sent, returned with a reason, then approved', function () {
        [$conference, $admin] = cycleConference(['copyright_required' => true, 'copyright_publisher' => 'springer']);
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted]);
        $author = $conference->path()."/submissions/{$paper->id}/copyright";
        $check = adminSubmissionUrl($conference, $paper, '/copyright');

        $this->actingAs($admin)->put($check, ['status' => 'returned', 'note' => 'Signature absente'])->assertSessionHasErrors('status');

        $this->actingAs($paper->user)->post($author, ['form' => pdfUpload()])->assertSessionHasNoErrors();
        expect($paper->fresh()->copyright_status)->toBe(CopyrightStatus::Pending);

        $this->actingAs($admin)->put($check, ['status' => 'returned'])->assertSessionHasErrors('note');
        $this->actingAs($admin)->put($check, ['status' => 'returned', 'note' => 'Signature absente'])->assertSessionHasNoErrors();
        Notification::assertSentTo($paper->user, ConferenceMail::class, fn (ConferenceMail $mail) => $mail->key === 'copyright_returned' && $mail->message === 'Signature absente');

        $this->actingAs($paper->user)->post($author, ['form' => pdfUpload()]);
        $this->actingAs($admin)->put($check, ['status' => 'approved']);
        expect($paper->fresh()->copyright_status)->toBe(CopyrightStatus::Approved);

        // Approved is final.
        $this->actingAs($paper->user)->post($author, ['form' => pdfUpload()])->assertForbidden();
    });

    test('reviewers never get the signed files in double blind', function () {
        [$conference, $admin] = cycleConference(['review_mode' => ReviewMode::DoubleBlind]);
        Storage::disk('local')->put('signed.pdf', '%PDF');
        $paper = submittedPaper($conference, null, [
            'status' => SubmissionStatus::Accepted, 'final_file_path' => 'signed.pdf', 'copyright_path' => 'signed.pdf',
        ]);
        $annex = $paper->annexes()->create(['name' => 'Idrissi-data.csv', 'path' => 'signed.pdf', 'size' => 1]);
        $reviewer = reviewerOf($conference);
        $paper->reviews()->create(['user_id' => $reviewer->id, 'due_on' => '2027-03-01', 'submitted_at' => now(), 'score' => 4]);

        foreach (['final', 'copyright'] as $file) {
            $this->actingAs($reviewer)->get("/files/submissions/{$paper->id}/{$file}")->assertNotFound();
            $this->actingAs($admin)->get("/files/submissions/{$paper->id}/{$file}")->assertOk();
        }

        $url = "/files/submissions/{$paper->id}/annexes/{$annex->id}";
        expect($this->actingAs($reviewer)->get($url)->assertOk()->headers->get('content-disposition'))->not->toContain('Idrissi');
        expect($this->actingAs($admin)->get($url)->headers->get('content-disposition'))->toContain('Idrissi');
        $this->actingAs(User::factory()->create())->get($url)->assertNotFound();
    });
});
