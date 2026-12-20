<?php

use App\Enums\EstablishmentRole;
use App\Models\Conference;
use App\Models\Establishment;
use App\Models\User;
use App\Rules\AvailableSlug;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Validator;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

function conferenceUrl(Conference $conference, string $page = ''): string
{
    return '/'.$conference->establishment->slug.'/'.$conference->slug.$page;
}

test('a published conference is resolved from its two slugs', function () {
    $conference = Conference::factory()->create(['acronym' => 'TEST 2027']);

    $this->get(conferenceUrl($conference))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('conference/home')
            ->where('conference.acronym', 'TEST 2027')
            ->where('conference.path', conferenceUrl($conference))
        );
});

test('every public page of a conference renders', function (string $page, string $component) {
    $conference = Conference::factory()->create();

    $this->get(conferenceUrl($conference, $page))
        ->assertOk()
        ->assertInertia(fn (Assert $inertia) => $inertia->component($component));
})->with([
    ['/programme', 'conference/programme'],
    ['/fees', 'conference/fees'],
    ['/committees', 'conference/committees'],
    ['/city', 'conference/city'],
]);

test('an unknown establishment or conference is a 404', function () {
    $conference = Conference::factory()->create();

    $this->get('/nowhere/'.$conference->slug)->assertNotFound();
    $this->get('/'.$conference->establishment->slug.'/nothing')->assertNotFound();
});

test('a conference cannot be reached through another establishment', function () {
    $conference = Conference::factory()->create();
    $other = Establishment::factory()->create();

    $this->get('/'.$other->slug.'/'.$conference->slug)->assertNotFound();
});

test('content from another conference never appears on a site', function () {
    $conference = Conference::factory()->create();
    $conference->topics()->create(['name' => ['fr' => 'Le mien']]);

    $other = Conference::factory()->create();
    $other->topics()->create(['name' => ['fr' => 'Celui des autres']]);

    $this->get(conferenceUrl($conference))
        ->assertInertia(fn (Assert $page) => $page
            ->has('topics', 1)
            ->where('topics.0.name', 'Le mien')
        );
});

test('a draft is hidden from guests and from other establishments', function () {
    $conference = Conference::factory()->draft()->create();

    $this->get(conferenceUrl($conference))->assertNotFound();

    $outsider = User::factory()->create();
    Establishment::factory()->create()->addMember($outsider, EstablishmentRole::Owner);

    $this->actingAs($outsider)->get(conferenceUrl($conference))->assertNotFound();
});

test('a member of the establishment can preview a draft', function () {
    $conference = Conference::factory()->draft()->create();
    $member = User::factory()->create();
    $conference->establishment->addMember($member, EstablishmentRole::Admin);

    $this->actingAs($member)
        ->get(conferenceUrl($conference))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('conference.published', false));
});

test('drafts are not listed on the platform home page', function () {
    Conference::factory()->create();
    Conference::factory()->draft()->create();

    $this->get('/')->assertInertia(fn (Assert $page) => $page->has('upcoming', 1));
});

test('content is served in the requested locale and falls back to the default', function () {
    $conference = Conference::factory()->create([
        'name' => ['fr' => 'Nom français', 'en' => 'English name'],
        'tagline' => ['fr' => 'Seulement en français'],
        'locales' => ['fr', 'en', 'ar'],
    ]);

    $this->get(conferenceUrl($conference))
        ->assertInertia(fn (Assert $page) => $page
            ->where('conference.locale', 'fr')
            ->where('conference.name', 'Nom français'));

    // The choice is remembered for the following pages.
    $this->get(conferenceUrl($conference).'?lang=en');
    $this->get(conferenceUrl($conference, '/fees'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('conference.locale', 'en')
            ->where('conference.name', 'English name')
            ->where('conference.tagline', 'Seulement en français'));

    $this->get(conferenceUrl($conference).'?lang=ar')
        ->assertInertia(fn (Assert $page) => $page
            ->where('conference.direction', 'rtl')
            ->where('conference.name', 'Nom français'));
});

test('a locale the conference does not offer is ignored', function () {
    $conference = Conference::factory()->create(['locales' => ['fr']]);

    $this->get(conferenceUrl($conference).'?lang=en')
        ->assertInertia(fn (Assert $page) => $page->where('conference.locale', 'fr'));
});

test('application routes are not shadowed by tenant slugs', function () {
    $this->get('/settings/profile')->assertRedirect('/login');
});

test('reserved and malformed slugs are rejected', function (string $slug, bool $valid) {
    $validator = Validator::make(['slug' => $slug], ['slug' => [new AvailableSlug]]);

    expect($validator->passes())->toBe($valid);
})->with([
    ['fst-tanger', true],
    ['uae2027', true],
    ['login', false],
    ['settings', false],
    ['dashboard', false],
    ['conferences', false],
    ['Fst-Tanger', false],
    ['fst--tanger', false],
    ['-fst', false],
    ['fst tanger', false],
]);
