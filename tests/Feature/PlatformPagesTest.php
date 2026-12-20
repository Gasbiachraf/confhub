<?php

use App\Models\Conference;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(fn () => $this->travelTo('2027-03-01'));

test('the landing page previews at most three upcoming published conferences', function () {
    foreach (range(1, 4) as $month) {
        Conference::factory()->create([
            'starts_on' => "2027-0{$month}-10",
            'ends_on' => "2027-0{$month}-12",
            'submission_deadline' => '2027-01-15',
            'notification_date' => '2027-01-20',
            'final_version_deadline' => '2027-01-25',
        ]);
    }

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('welcome')
            // January and February are over; March and April remain.
            ->has('upcoming', 2)
            ->where('upcoming.0.startsOn', '2027-03-10'));
});

test('the landing page keeps drafts out', function () {
    Conference::factory()->draft()->create();

    $this->get('/')->assertInertia(fn (Assert $page) => $page->has('upcoming', 0));
});

test('the directory splits upcoming and past conferences and hides drafts', function () {
    Conference::factory()->create([
        'acronym' => 'OLD',
        'starts_on' => '2026-05-10',
        'ends_on' => '2026-05-12',
        'submission_deadline' => '2026-01-15',
        'notification_date' => '2026-02-15',
        'final_version_deadline' => '2026-03-15',
    ]);
    Conference::factory()->create(['acronym' => 'NEXT']);
    Conference::factory()->draft()->create(['acronym' => 'DRAFT']);

    $this->get('/conferences')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('platform/conferences')
            ->has('upcoming', 1)
            ->where('upcoming.0.acronym', 'NEXT')
            ->has('past', 1)
            ->where('past.0.acronym', 'OLD'));
});

test('the directory tells which calls for papers are still open', function () {
    Conference::factory()->create(['submission_deadline' => '2027-04-01']);
    Conference::factory()->create([
        'submission_deadline' => '2027-02-01',
        'starts_on' => '2027-06-10',
        'ends_on' => '2027-06-12',
    ]);

    $this->get('/conferences')->assertInertia(fn (Assert $page) => $page
        ->where('upcoming.0.submissionsOpen', true)
        ->where('upcoming.1.submissionsOpen', false));
});
