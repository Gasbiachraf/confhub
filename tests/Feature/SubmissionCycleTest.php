<?php

use App\Enums\EstablishmentRole;
use App\Enums\Recommendation;
use App\Enums\ReviewMode;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\ConferenceInvitation;
use App\Models\Review;
use App\Models\Submission;
use App\Models\User;
use App\Notifications\DecisionMade;
use App\Notifications\ReviewerInvited;
use App\Notifications\ReviewRequested;
use App\Notifications\SubmissionReceived;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(function () {
    Storage::fake('local');
    Notification::fake();
});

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
        'keywords' => 'apprentissage, prévision',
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
    $path = "submissions/{$conference->id}/paper.pdf";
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

describe('author', function () {
    test('guests are sent to log in before submitting', function () {
        [$conference] = cycleConference();

        $this->get($conference->path().'/submit')->assertRedirect('/login');
    });

    test('an author submits a paper', function () {
        [$conference] = cycleConference();
        $author = User::factory()->create();

        $response = $this->actingAs($author)
            ->post($conference->path().'/submissions', paperPayload($conference));

        $submission = Submission::sole();
        $response->assertRedirect($conference->path().'/submissions/'.$submission->id);

        expect($submission->number)->toBe(1)
            ->and($submission->status)->toBe(SubmissionStatus::Submitted)
            ->and($submission->user_id)->toBe($author->id)
            ->and($submission->locale)->toBe('fr');
        Storage::disk('local')->assertExists($submission->file_path);
        Notification::assertSentTo($author, SubmissionReceived::class);
    });

    test('papers are numbered per conference', function () {
        [$conference] = cycleConference();
        [$other] = cycleConference();
        submittedPaper($other);
        submittedPaper($conference);

        $this->actingAs(User::factory()->create())
            ->post($conference->path().'/submissions', paperPayload($conference));

        expect($conference->submissions()->max('number'))->toBe(2);
    });

    test('submissions close after the deadline', function () {
        [$conference] = cycleConference(['submission_deadline' => '2026-11-01']);

        $this->actingAs(User::factory()->create())
            ->post($conference->path().'/submissions', paperPayload($conference))
            ->assertRedirect($conference->path().'/submit');

        expect(Submission::count())->toBe(0);
    });

    test('the topic must belong to the conference and the file must be a PDF', function () {
        [$conference] = cycleConference();
        [$other] = cycleConference();

        $this->actingAs(User::factory()->create())
            ->post($conference->path().'/submissions', paperPayload($conference, [
                'topic_id' => $other->topics()->first()->id,
                'paper' => UploadedFile::fake()->create('paper.docx', 20, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
            ]))
            ->assertSessionHasErrors(['topic_id', 'paper']);

        expect(Submission::count())->toBe(0);
    });

    test('an author only sees their own papers', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference);

        $this->actingAs($paper->user)
            ->get($conference->path().'/submissions/'.$paper->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('conference/submission')->where('submission.id', $paper->id));

        $this->actingAs(User::factory()->create())
            ->get($conference->path().'/submissions/'.$paper->id)
            ->assertNotFound();
    });

    test('a paper is only visible through its own conference', function () {
        [$conference] = cycleConference();
        [$other] = cycleConference();
        $paper = submittedPaper($conference);

        $this->actingAs($paper->user)
            ->get($other->path().'/submissions/'.$paper->id)
            ->assertNotFound();
    });

    test('an author can withdraw a paper until it is decided', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference);
        $decided = submittedPaper($conference, $paper->user, ['status' => SubmissionStatus::Rejected]);

        $this->actingAs($paper->user)->post($conference->path()."/submissions/{$paper->id}/withdraw");
        $this->actingAs($paper->user)
            ->post($conference->path()."/submissions/{$decided->id}/withdraw")
            ->assertForbidden();

        expect($paper->fresh()->status)->toBe(SubmissionStatus::Withdrawn)
            ->and($decided->fresh()->status)->toBe(SubmissionStatus::Rejected);
    });

    test('the final version can only be uploaded once accepted', function () {
        [$conference] = cycleConference();
        $pending = submittedPaper($conference);
        $accepted = submittedPaper($conference, $pending->user, ['status' => SubmissionStatus::Accepted]);
        $file = fn () => ['paper' => UploadedFile::fake()->create('final.pdf', 100, 'application/pdf')];

        $this->actingAs($pending->user)
            ->post($conference->path()."/submissions/{$pending->id}/final", $file())
            ->assertForbidden();

        $this->actingAs($pending->user)
            ->post($conference->path()."/submissions/{$accepted->id}/final", $file())
            ->assertRedirect();

        expect($accepted->fresh()->final_file_path)->not->toBeNull()
            ->and($pending->fresh()->final_file_path)->toBeNull();
    });

    test('reviews reach the author only after the decision, without names or confidential notes', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview]);
        $reviewer = reviewerOf($conference);
        $paper->reviews()->create([
            'user_id' => $reviewer->id,
            'due_on' => '2027-03-01',
            'score' => 4,
            'recommendation' => Recommendation::Accept,
            'comments' => 'Solide.',
            'confidential_comments' => 'Secret pour le comité',
            'submitted_at' => now(),
        ]);
        $url = $conference->path().'/submissions/'.$paper->id;

        $this->actingAs($paper->user)->get($url)
            ->assertInertia(fn (Assert $page) => $page->has('submission.reviews', 0));

        $paper->update(['status' => SubmissionStatus::Accepted]);

        $response = $this->actingAs($paper->user)->get($url);
        $response->assertInertia(fn (Assert $page) => $page
            ->has('submission.reviews', 1)
            ->where('submission.reviews.0.comments', 'Solide.')
            ->missing('submission.reviews.0.confidentialComments')
            ->missing('submission.reviews.0.reviewer'));
        expect($response->getContent())
            ->not->toContain('Secret pour le comité')
            ->not->toContain($reviewer->email);
    });
});

describe('paper files', function () {
    test('only the author, the organisers and assigned reviewers can download a paper', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference);
        $assigned = reviewerOf($conference);
        $unassigned = reviewerOf($conference);
        $paper->reviews()->create(['user_id' => $assigned->id, 'due_on' => '2027-03-01']);
        $url = "/files/submissions/{$paper->id}/paper";

        $this->actingAs($paper->user)->get($url)->assertOk();
        $this->actingAs($admin)->get($url)->assertOk();
        $this->actingAs($assigned)->get($url)->assertOk();
        $this->actingAs($unassigned)->get($url)->assertNotFound();
        $this->actingAs(User::factory()->create())->get($url)->assertNotFound();
    });
});

describe('organisers', function () {
    test('outsiders cannot open the submissions of a conference', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference);

        $this->actingAs(User::factory()->create())
            ->get("/admin/conferences/{$conference->id}/submissions")
            ->assertNotFound();
        $this->actingAs(User::factory()->create())
            ->get(adminSubmissionUrl($conference, $paper))
            ->assertNotFound();
    });

    test('the paper page lists reviewers who can be assigned, flagging authors', function () {
        $this->travelTo('2026-11-17');
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference);
        $reviewer = reviewerOf($conference);
        $conference->addReviewer($paper->user);
        $paper->reviews()->create(['user_id' => reviewerOf($conference)->id, 'due_on' => '2027-03-01']);

        $this->actingAs($admin)
            ->get(adminSubmissionUrl($conference, $paper))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/editor/submission')
                ->has('submission.reviews', 1)
                ->has('candidates', 2)
                ->where('candidates', fn ($candidates) => collect($candidates)->firstWhere('id', $paper->user_id)['conflict'] === true
                    && collect($candidates)->firstWhere('id', $reviewer->id)['conflict'] === false)
                ->where('defaultDueOn', '2027-03-08'));
    });

    test('the submissions list and the reading committee page open', function () {
        [$conference, $admin] = cycleConference();
        submittedPaper($conference);
        reviewerOf($conference);

        $this->actingAs($admin)
            ->get("/admin/conferences/{$conference->id}/submissions?status=submitted")
            ->assertInertia(fn (Assert $page) => $page->has('submissions', 1)->where('counts.submitted', 1));
        $this->actingAs($admin)
            ->get("/admin/conferences/{$conference->id}/reviewers")
            ->assertInertia(fn (Assert $page) => $page->has('reviewers', 1)->where('reviewMode', 'single_blind'));
    });

    test('a paper of another conference is a 404 in the editor', function () {
        [$conference, $admin] = cycleConference();
        [$other] = cycleConference();
        $foreign = submittedPaper($other);

        $this->actingAs($admin)->get(adminSubmissionUrl($conference, $foreign))->assertNotFound();
    });

    test('assigning a reviewer starts the review and notifies them', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference);
        $reviewer = reviewerOf($conference);

        $this->actingAs($admin)
            ->post(adminSubmissionUrl($conference, $paper, '/reviews'), ['user_id' => $reviewer->id, 'due_on' => '2027-03-01'])
            ->assertRedirect(adminSubmissionUrl($conference, $paper));

        expect($paper->fresh()->status)->toBe(SubmissionStatus::UnderReview)
            ->and($paper->reviews()->sole()->user_id)->toBe($reviewer->id);
        Notification::assertSentTo($reviewer, ReviewRequested::class);
    });

    test('only committee members who did not write the paper can be assigned', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference);
        $outsider = User::factory()->create();
        $coAuthor = reviewerOf($conference);
        $paper->update(['authors' => [...$paper->authors, ['name' => $coAuthor->name, 'email' => strtoupper($coAuthor->email), 'affiliation' => null]]]);

        foreach ([$outsider, $coAuthor] as $user) {
            $this->actingAs($admin)
                ->post(adminSubmissionUrl($conference, $paper, '/reviews'), ['user_id' => $user->id, 'due_on' => '2027-03-01'])
                ->assertSessionHasErrors('user_id');
        }

        expect($paper->reviews()->count())->toBe(0);
    });

    test('removing the last pending reviewer returns the paper to registered', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview]);
        $review = $paper->reviews()->create(['user_id' => reviewerOf($conference)->id, 'due_on' => '2027-03-01']);
        $done = submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview])
            ->reviews()->create(['user_id' => reviewerOf($conference)->id, 'due_on' => '2027-03-01', 'submitted_at' => now(), 'score' => 3]);

        $this->actingAs($admin)->delete(adminSubmissionUrl($conference, $paper, "/reviews/{$review->id}"));
        $this->actingAs($admin)->delete(adminSubmissionUrl($conference, $done->submission, "/reviews/{$done->id}"));

        expect($paper->fresh()->status)->toBe(SubmissionStatus::Submitted)
            ->and(Review::find($review->id))->toBeNull()
            ->and(Review::find($done->id))->not->toBeNull();
    });

    test('the decision is recorded once and sent to the author', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview]);
        $url = adminSubmissionUrl($conference, $paper, '/decision');

        $this->actingAs($admin)->post($url, ['decision' => 'accepted', 'message' => 'Bravo.']);
        $this->actingAs($admin)->post($url, ['decision' => 'rejected'])->assertSessionHasErrors('decision');

        $paper->refresh();
        expect($paper->status)->toBe(SubmissionStatus::Accepted)
            ->and($paper->decision_message)->toBe('Bravo.')
            ->and($paper->decided_at)->not->toBeNull();
        Notification::assertSentToTimes($paper->user, DecisionMade::class, 1);
    });
});

describe('reviewers', function () {
    test('a reviewer writes and corrects their review until the decision', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview]);
        $reviewer = reviewerOf($conference);
        $review = $paper->reviews()->create(['user_id' => $reviewer->id, 'due_on' => '2027-03-01']);
        $data = ['score' => 4, 'recommendation' => 'accept', 'comments' => str_repeat('Argumenté. ', 5)];

        $this->actingAs($reviewer)->put("/reviews/{$review->id}", $data)->assertRedirect("/reviews/{$review->id}");
        expect($review->fresh()->submitted_at)->not->toBeNull();

        $this->actingAs(User::factory()->create())->put("/reviews/{$review->id}", $data)->assertNotFound();
        $this->actingAs(User::factory()->create())->get("/reviews/{$review->id}")->assertNotFound();

        $paper->update(['status' => SubmissionStatus::Rejected]);
        $this->actingAs($reviewer)->put("/reviews/{$review->id}", [...$data, 'score' => 1])->assertForbidden();
        expect($review->fresh()->score)->toBe(4);
    });

    test('double blind hides the authors from reviewers', function (ReviewMode $mode, bool $sees) {
        [$conference] = cycleConference(['review_mode' => $mode]);
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview]);
        $reviewer = reviewerOf($conference);
        $review = $paper->reviews()->create(['user_id' => $reviewer->id, 'due_on' => '2027-03-01']);

        $response = $this->actingAs($reviewer)->get("/reviews/{$review->id}");

        $response->assertInertia(fn (Assert $page) => $page->where('paper.blind', ! $sees));
        expect(str_contains($response->getContent(), $paper->user->email))->toBe($sees);
    })->with([
        'single blind' => [ReviewMode::SingleBlind, true],
        'double blind' => [ReviewMode::DoubleBlind, false],
    ]);
});

describe('reading committee', function () {
    test('inviting a reviewer emails a link whose token is stored hashed', function () {
        [$conference, $admin] = cycleConference();

        $this->actingAs($admin)
            ->post("/admin/conferences/{$conference->id}/reviewers", ['email' => 'Expert@Example.com'])
            ->assertRedirect();

        $invitation = ConferenceInvitation::sole();
        expect($invitation->email)->toBe('expert@example.com');

        Notification::assertSentTo(
            new AnonymousNotifiable,
            ReviewerInvited::class,
            fn (ReviewerInvited $notification) => ConferenceInvitation::hash($notification->token) === $invitation->token_hash
                && strlen($notification->token) === 48,
        );
    });

    test('only the invited address can accept, and only once', function () {
        [$conference] = cycleConference();
        $invitation = $conference->invitations()->make(['email' => 'expert@example.com', 'role' => 'reviewer']);
        $token = $invitation->issueToken();
        $invitation->save();
        $invited = User::factory()->create(['email' => 'Expert@example.com']);

        $this->actingAs(User::factory()->create())->post("/invitations/{$token}")->assertForbidden();
        $this->actingAs($invited)->post("/invitations/{$token}")->assertRedirect('/reviews');
        $this->actingAs($invited)->post("/invitations/{$token}")->assertStatus(410);
        $this->actingAs($invited)->get('/invitations/not-a-token')->assertNotFound();

        expect($conference->hasReviewer($invited))->toBeTrue();
    });

    test('a reviewer with reviews in progress cannot be removed', function () {
        [$conference, $admin] = cycleConference();
        $reviewer = reviewerOf($conference);
        submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview])
            ->reviews()->create(['user_id' => $reviewer->id, 'due_on' => '2027-03-01']);
        $free = reviewerOf($conference);

        $this->actingAs($admin)->delete("/admin/conferences/{$conference->id}/reviewers/{$reviewer->id}");
        $this->actingAs($admin)->delete("/admin/conferences/{$conference->id}/reviewers/{$free->id}");

        expect($conference->hasReviewer($reviewer))->toBeTrue()
            ->and($conference->hasReviewer($free))->toBeFalse();
    });
});

test('authors and reviewers land on their work, not on the onboarding', function () {
    [$conference] = cycleConference();
    $paper = submittedPaper($conference);

    $this->actingAs($paper->user)
        ->get('/dashboard')
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->has('submissions', 1)
            ->where('submissions.0.url', $conference->path().'/submissions/'.$paper->id));
});
