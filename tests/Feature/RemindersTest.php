<?php

use App\Enums\RevisionKind;
use App\Enums\SubmissionStatus;
use App\Notifications\ConferenceMail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(function () {
    Storage::fake('local');
    Notification::fake();
});

/** Runs the command on each day and returns the keys sent to someone. */
function remindersOn(array $days, object $person): array
{
    foreach ($days as $day) {
        test()->travelTo("{$day} 08:00");
        test()->artisan('conferences:remind')->assertSuccessful();
    }

    return Notification::sent($person, ConferenceMail::class)->map(fn (ConferenceMail $mail) => $mail->key)->values()->all();
}

test('a reviewer is reminded three days before, then twice when late', function () {
    [$conference] = cycleConference();
    $reviewer = reviewerOf($conference);
    submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview])
        ->reviews()->create(['user_id' => $reviewer->id, 'due_on' => '2027-03-01']);

    expect(remindersOn(
        ['2027-02-25', '2027-02-26', '2027-02-26', '2027-02-27', '2027-03-01', '2027-03-02', '2027-03-05', '2027-03-08', '2027-03-20'],
        $reviewer,
    ))->toBe(['review_due_soon', 'review_overdue', 'review_overdue']);
});

test('finished, declined and decided reviews are left alone', function () {
    [$conference] = cycleConference();
    $reviewer = reviewerOf($conference);
    $review = fn (SubmissionStatus $status, array $attributes) => submittedPaper($conference, null, ['status' => $status])
        ->reviews()->create(['user_id' => $reviewer->id, 'due_on' => '2027-03-01', ...$attributes]);
    $review(SubmissionStatus::UnderReview, ['submitted_at' => now()]);
    $review(SubmissionStatus::UnderReview, ['declined_at' => now()]);
    $review(SubmissionStatus::Accepted, []);

    expect(remindersOn(['2027-02-27', '2027-03-02'], $reviewer))->toBe([]);
});

test('authors are reminded of the final version until it arrives', function () {
    [$conference] = cycleConference();
    $missing = submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted]);
    $sent = submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted, 'final_file_path' => 'x.pdf']);
    $days = ['2027-04-02', '2027-04-03', '2027-04-04', '2027-04-09', '2027-04-10', '2027-04-11'];

    expect(remindersOn($days, $missing->user))->toBe(['final_reminder', 'final_reminder'])
        ->and(Notification::sent($sent->user, ConferenceMail::class))->toHaveCount(0);
});

test('authors are reminded once of a revision', function () {
    [$conference] = cycleConference();
    $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::RevisionRequested]);
    $paper->revisions()->create(['round' => 1, 'kind' => RevisionKind::Minor, 'due_on' => '2027-02-15']);

    expect(remindersOn(['2027-02-10', '2027-02-12', '2027-02-13', '2027-02-16'], $paper->user))->toBe(['revision_reminder']);
});

test('every message exists in every language', function () {
    $flatten = fn (string $locale, string $file) => array_keys(Arr::dot(require lang_path("{$locale}/{$file}.php")));

    foreach (['mails', 'submissions', 'certificates'] as $file) {
        // Reviewers and organisers work in French only.
        $public = array_values(array_filter(
            $flatten('fr', $file),
            fn (string $key) => ! preg_match('/^(mail\.)?(review_|invitation_|organiser_)/', $key),
        ));

        expect($flatten('en', $file))->toEqualCanonicalizing($public)
            ->and($flatten('ar', $file))->toEqualCanonicalizing($public);
    }
});

test('the reminders run every day', function () {
    $this->artisan('schedule:list')->expectsOutputToContain('conferences:remind')->assertSuccessful();
});
