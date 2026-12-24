<?php

use App\Enums\EstablishmentRole;
use App\Enums\FeeCategory;
use App\Enums\RegistrationStatus;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Registration;
use App\Models\User;
use App\Notifications\ConferenceMail;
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
    $this->travelTo('2027-04-01');
});

/** Open for registration, with every fee rule in use. */
function paidConference(array $attributes = []): array
{
    [$conference, $admin] = cycleConference([
        'registration_open' => true,
        'currency' => 'MAD',
        'second_currency' => 'EUR',
        'early_until' => '2027-04-15',
        'member_organisation' => 'IEEE',
        'member_discount' => 20,
        'offers_online' => true,
        'in_person_extra' => 500,
        'second_in_person_extra' => 50,
        ...$attributes,
    ]);
    $conference->fees()->create([
        'category' => FeeCategory::Researcher, 'amount' => 2500, 'late_amount' => 3000, 'second_amount' => 250, 'second_late_amount' => 300,
    ]);
    // No price in euros, and the same price early and late.
    $conference->fees()->create(['category' => FeeCategory::Student, 'amount' => 1000]);

    return [$conference, $admin];
}

function registrationPayload(array $overrides = []): array
{
    return [
        'name' => 'Participant', 'affiliation' => 'FST', 'country' => 'Maroc',
        'category' => 'researcher', 'attendance' => 'online', 'currency' => 'MAD', 'member' => false,
        ...$overrides,
    ];
}

test('the amount follows the date, currency, membership and attendance', function (string $day, array $choice, int $total) {
    [$conference] = paidConference();
    $this->travelTo($day);

    $this->actingAs(User::factory()->create())
        ->post($conference->path().'/register', registrationPayload([
            ...$choice,
            // A price sent by the browser is ignored.
            'total_amount' => 1,
        ]))->assertSessionHasNoErrors();

    expect(Registration::sole()->total_amount)->toBe($total);
})->with([
    'early' => ['2027-04-15 22:00', [], 2500],
    'late' => ['2027-04-16', [], 3000],
    'in person' => ['2027-04-01', ['attendance' => 'in_person'], 3000],
    'euros, late, in person' => ['2027-04-16', ['currency' => 'EUR', 'attendance' => 'in_person'], 350],
    'member, in person: the extra is not discounted' => ['2027-04-01', fn () => ['member' => true, 'member_proof' => pdfUpload(), 'attendance' => 'in_person'], 2500],
    'student without a late price' => ['2027-04-16', fn () => ['category' => 'student', 'student_proof' => pdfUpload()], 1000],
]);

test('proofs are required and the choice must exist', function (array $choice, string $field) {
    [$conference] = paidConference();

    $this->actingAs(User::factory()->create())
        ->post($conference->path().'/register', registrationPayload($choice))
        ->assertSessionHasErrors($field);

    expect(Registration::count())->toBe(0);
})->with([
    'student without a card' => [['category' => 'student'], 'student_proof'],
    'member without a card' => [['member' => true], 'member_proof'],
    'proof of the wrong type' => [fn () => ['category' => 'student', 'student_proof' => UploadedFile::fake()->create('card.exe', 5, 'application/x-msdownload')], 'student_proof'],
    'no price in this currency' => [fn () => ['category' => 'student', 'student_proof' => pdfUpload(), 'currency' => 'EUR'], 'category'],
    'category not offered' => [['category' => 'industrial'], 'category'],
    'unknown currency' => [['currency' => 'USD'], 'currency'],
]);

test('registration can be closed by a switch or a date', function (array $attributes) {
    [$conference] = paidConference($attributes);

    $this->actingAs(User::factory()->create())->post($conference->path().'/register', registrationPayload());

    expect(Registration::count())->toBe(0);
})->with([
    'switched off' => [['registration_open' => false]],
    'date passed' => [['registration_closes_on' => '2027-03-31']],
]);

test('an accepted paper of one\'s own can be linked, once', function () {
    [$conference] = paidConference();
    $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted]);
    $refused = submittedPaper($conference, $paper->user, ['status' => SubmissionStatus::Rejected]);
    $foreign = submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted]);
    $send = fn ($id) => $this->actingAs($paper->user)->post($conference->path().'/register', registrationPayload(['submission_id' => $id]));

    $send($refused->id)->assertSessionHasErrors('submission_id');
    $send($foreign->id)->assertSessionHasErrors('submission_id');
    $send($paper->id)->assertSessionHasNoErrors();
    $send($paper->id)->assertSessionHasErrors('submission_id');

    expect(Registration::sole()->submission_id)->toBe($paper->id);
});

test('an organiser confirms, checks in and can decline with a reason', function () {
    [$conference, $admin] = paidConference();
    $participant = User::factory()->create();
    $this->actingAs($participant)->post($conference->path().'/register', registrationPayload());
    $registration = Registration::sole();
    $url = "/admin/conferences/{$conference->id}/registrations/{$registration->id}";

    $this->actingAs($admin)->post("{$url}/attendance")->assertNotFound();
    $this->actingAs($admin)->put($url, ['status' => 'confirmed'])->assertSessionHasNoErrors();
    Notification::assertSentTo($participant, ConferenceMail::class, fn (ConferenceMail $mail) => $mail->key === 'registration_confirmed');

    $this->actingAs($admin)->post("{$url}/attendance");
    expect($registration->fresh()->attended_at)->not->toBeNull();

    $this->actingAs($admin)->put($url, ['status' => 'declined'])->assertSessionHasErrors('message');
    $this->actingAs($admin)->put($url, ['status' => 'declined', 'message' => 'Paiement non reçu']);
    expect($registration->fresh()->status)->toBe(RegistrationStatus::Declined);
});

test('participants cancel only their own pending registration', function () {
    [$conference] = paidConference();
    $participant = User::factory()->create();
    $this->actingAs($participant)->post($conference->path().'/register', registrationPayload());
    $registration = Registration::sole();
    $url = $conference->path()."/register/{$registration->id}";

    $this->actingAs(User::factory()->create())->delete($url)->assertNotFound();
    $this->actingAs($participant)->delete($url)->assertRedirect();
    expect($registration->fresh()->status)->toBe(RegistrationStatus::Cancelled);

    $registration->update(['status' => RegistrationStatus::Confirmed]);
    $this->actingAs($participant)->delete($url)->assertNotFound();
});

test('proofs are private to the participant and the organisers', function () {
    [$conference, $admin] = paidConference();
    $participant = User::factory()->create();
    $this->actingAs($participant)->post($conference->path().'/register', registrationPayload(['category' => 'student', 'student_proof' => pdfUpload()]));
    $url = '/files/registrations/'.Registration::sole()->id.'/student';

    [, $otherAdmin] = paidConference();
    $this->actingAs($admin)->get($url)->assertOk();
    $this->actingAs($otherAdmin)->get($url)->assertNotFound();
    $this->actingAs(User::factory()->create())->get($url)->assertNotFound();
});

test('the site and the back office show registrations', function () {
    [$conference, $admin] = paidConference();
    $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted]);

    $this->actingAs($paper->user)->get($conference->path().'/register')
        ->assertInertia(fn (Assert $page) => $page->component('conference/register')->where('open', true)->has('papers', 1)->has('fees', 2));
    $this->actingAs($admin)->get("/admin/conferences/{$conference->id}/registrations")
        ->assertInertia(fn (Assert $page) => $page->has('unregistered', 1)->has('registrations', 0));

    $this->actingAs($paper->user)->post($conference->path().'/register', registrationPayload(['submission_id' => $paper->id]));

    $this->actingAs($admin)->get("/admin/conferences/{$conference->id}/registrations")
        ->assertInertia(fn (Assert $page) => $page->has('unregistered', 0)->has('registrations', 1)->where('counts.pending', 1));
    $this->actingAs($admin)->get("/admin/conferences/{$conference->id}/registrations/export")->assertOk()->assertDownload();
});

test('the fee rules are saved from the editor', function () {
    $conference = Conference::factory()->draft()->create();
    $admin = User::factory()->create();
    $conference->establishment->addMember($admin, EstablishmentRole::Admin);
    $payload = [
        'currency' => 'MAD', 'second_currency' => 'EUR', 'early_until' => '2027-04-15',
        'member_organisation' => 'IEEE', 'member_discount' => 10, 'offers_online' => true, 'in_person_extra' => 100,
        'registration_open' => true,
        'fees' => ['student' => ['amount' => 100, 'late_amount' => 150, 'second_amount' => 10, 'second_late_amount' => 15]],
    ];
    $url = "/admin/conferences/{$conference->id}/fees";

    $this->actingAs($admin)->put($url, [...$payload, 'second_currency' => 'MAD'])->assertSessionHasErrors('second_currency');
    $this->actingAs($admin)->put($url, [...$payload, 'member_organisation' => ''])->assertSessionHasErrors('member_organisation');
    $this->actingAs($admin)->put($url, $payload)->assertSessionHasNoErrors();

    expect($conference->fresh()->member_discount)->toBe(10)
        ->and($conference->fees()->sole()->second_late_amount)->toBe(15);
});
