<?php

use App\Enums\ConferenceStatus;
use App\Enums\EstablishmentRole;
use App\Enums\FeeCategory;
use App\Models\Conference;
use App\Models\Establishment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

/** A conference and a user who belongs to its establishment. */
function editableConference(array $attributes = []): array
{
    $conference = Conference::factory()->draft()->create($attributes);
    $user = User::factory()->create();
    $conference->establishment->addMember($user, EstablishmentRole::Admin);

    return [$conference, $user];
}

function editorUrl(Conference $conference, string $section): string
{
    return "/admin/conferences/{$conference->id}/{$section}";
}

describe('onboarding', function () {
    test('a user without an establishment is invited to create one', function () {
        $this->actingAs(User::factory()->create())
            ->get('/dashboard')
            ->assertInertia(fn (Assert $page) => $page->component('dashboard')->has('establishments', 0));
    });

    test('creating an establishment makes the user its owner', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post('/admin/establishments', ['name' => 'FST Tanger', 'slug' => 'fst-tanger', 'city' => 'Tanger'])
            ->assertRedirect();

        $establishment = Establishment::firstWhere('slug', 'fst-tanger');
        expect($establishment->users()->first()->pivot->role)->toBe(EstablishmentRole::Owner->value);
    });

    test('an establishment slug cannot be reserved or taken', function () {
        Establishment::factory()->create(['slug' => 'taken']);
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post('/admin/establishments', ['name' => 'A', 'slug' => 'dashboard'])
            ->assertSessionHasErrors('slug');
        $this->actingAs($user)
            ->post('/admin/establishments', ['name' => 'A', 'slug' => 'taken'])
            ->assertSessionHasErrors('slug');
    });

    test('the dashboard lists only the user\'s own conferences', function () {
        [$mine, $user] = editableConference();
        Conference::factory()->create();

        $this->actingAs($user)
            ->get('/dashboard')
            ->assertInertia(fn (Assert $page) => $page
                ->has('establishments', 1)
                ->has('establishments.0.conferences', 1)
                ->where('establishments.0.conferences.0.id', $mine->id));
    });
});

describe('creating a conference', function () {
    $dates = [
        'submission_deadline' => '2027-01-31',
        'notification_date' => '2027-03-15',
        'final_version_deadline' => '2027-04-10',
        'starts_on' => '2027-05-13',
        'ends_on' => '2027-05-15',
    ];

    test('it starts as a draft in the chosen establishment', function () use ($dates) {
        $establishment = Establishment::factory()->create();
        $user = User::factory()->create();
        $establishment->addMember($user, EstablishmentRole::Owner);

        $this->actingAs($user)->post('/admin/conferences', [
            'establishment_id' => $establishment->id,
            'acronym' => 'TEST 2027',
            'name' => 'Conférence de test',
            'slug' => 'test-2027',
            ...$dates,
        ])->assertRedirect();

        $conference = $establishment->conferences()->firstOrFail();
        expect($conference->status)->toBe(ConferenceStatus::Draft)
            ->and($conference->name)->toBe(['fr' => 'Conférence de test'])
            ->and($conference->locales)->toBe(['fr', 'en']);
    });

    test('it cannot be created in someone else\'s establishment', function () use ($dates) {
        $other = Establishment::factory()->create();

        $this->actingAs(User::factory()->create())->post('/admin/conferences', [
            'establishment_id' => $other->id,
            'acronym' => 'X',
            'name' => 'X',
            'slug' => 'x',
            ...$dates,
        ])->assertSessionHasErrors('establishment_id');

        expect($other->conferences()->count())->toBe(0);
    });

    test('dates must follow the call-for-papers order', function () use ($dates) {
        [$conference, $user] = editableConference();

        $this->actingAs($user)
            ->put(editorUrl($conference, 'dates'), [...$dates, 'notification_date' => '2027-01-01'])
            ->assertSessionHasErrors('notification_date');
    });
});

describe('access', function () {
    test('guests are sent to the login page', function () {
        $conference = Conference::factory()->create();

        $this->get(editorUrl($conference, 'general'))->assertRedirect('/login');
    });

    test('members of another establishment get a 404, for reading and writing', function () {
        $conference = Conference::factory()->create();
        [, $outsider] = editableConference();

        $this->actingAs($outsider)->get(editorUrl($conference, 'general'))->assertNotFound();
        $this->actingAs($outsider)->put(editorUrl($conference, 'topics'), ['topics' => []])->assertNotFound();
        $this->actingAs($outsider)->post(editorUrl($conference, 'publication'))->assertNotFound();
    });

    test('every section opens for a member', function (string $section) {
        [$conference, $user] = editableConference();
        $component = $section === 'submissions/create' ? 'submission-create' : $section;

        $this->actingAs($user)
            ->get(editorUrl($conference, $section))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component("admin/editor/{$component}")
                ->where('editor.id', $conference->id));
    })->with([
        'general', 'dates', 'topics', 'highlights', 'committees', 'fees', 'programme', 'city', 'publication',
        'rules', 'submissions', 'submissions/create', 'reviewers',
        'registrations', 'schedule', 'emails', 'certificates', 'proceedings', 'team',
    ]);
});

describe('editing lists', function () {
    test('topics are created, updated, reordered and deleted in one save', function () {
        [$conference, $user] = editableConference();
        $kept = $conference->topics()->create(['name' => ['fr' => 'Ancien'], 'position' => 0]);
        $conference->topics()->create(['name' => ['fr' => 'Supprimé'], 'position' => 1]);

        $this->actingAs($user)->put(editorUrl($conference, 'topics'), [
            'topics' => [
                ['id' => null, 'name' => ['fr' => 'Nouveau', 'en' => 'New']],
                ['id' => $kept->id, 'name' => ['fr' => 'Renommé']],
            ],
        ])->assertRedirect(editorUrl($conference, 'topics'));

        $topics = $conference->topics()->get();
        expect($topics)->toHaveCount(2)
            ->and($topics[0]->name)->toBe(['fr' => 'Nouveau', 'en' => 'New'])
            ->and($topics[1]->id)->toBe($kept->id)
            ->and($topics[1]->name)->toBe(['fr' => 'Renommé']);
    });

    test('an id from another conference can never be modified', function () {
        [$conference, $user] = editableConference();
        $foreign = Conference::factory()->create()->topics()->create(['name' => ['fr' => 'Pas à vous']]);

        $this->actingAs($user)->put(editorUrl($conference, 'topics'), [
            'topics' => [['id' => $foreign->id, 'name' => ['fr' => 'Piraté']]],
        ]);

        expect($foreign->fresh()->name)->toBe(['fr' => 'Pas à vous'])
            ->and($conference->topics()->first()->name)->toBe(['fr' => 'Piraté']);
    });

    test('the main language is required, the others are optional', function () {
        [$conference, $user] = editableConference();

        $this->actingAs($user)
            ->put(editorUrl($conference, 'topics'), ['topics' => [['name' => ['en' => 'Only English']]]])
            ->assertSessionHasErrors('topics.0.name.fr');
    });

    test('a fee without an amount is not offered', function () {
        [$conference, $user] = editableConference();
        $conference->fees()->create(['category' => FeeCategory::Industrial, 'amount' => 4000]);

        $this->actingAs($user)->put(editorUrl($conference, 'fees'), [
            'currency' => 'EUR',
            'fees' => [
                'student' => ['amount' => '150', 'description' => ['fr' => 'Doctorants']],
                'researcher' => ['amount' => '300'],
                'industrial' => ['amount' => ''],
            ],
        ])->assertSessionHasNoErrors();

        expect($conference->fresh()->currency)->toBe('EUR')
            ->and($conference->fees()->pluck('amount', 'category')->all())
            ->toBe(['student' => 150, 'researcher' => 300]);
    });

    test('an emptied committee is removed', function () {
        [$conference, $user] = editableConference();

        $this->actingAs($user)->put(editorUrl($conference, 'committees'), [
            'committees' => [
                'organisation' => [['name' => 'Pr. A', 'role' => ['fr' => 'Président']]],
                'scientific' => [],
                'programme' => [],
            ],
        ])->assertSessionHasNoErrors();
        expect($conference->committees()->count())->toBe(1);

        $this->actingAs($user)->put(editorUrl($conference, 'committees'), [
            'committees' => ['organisation' => [], 'scientific' => [], 'programme' => []],
        ]);
        expect($conference->committees()->count())->toBe(0);
    });

    test('sessions must fall within the conference and end after they start', function () {
        [$conference, $user] = editableConference(['starts_on' => '2027-05-13', 'ends_on' => '2027-05-15']);
        $session = fn (array $overrides) => [
            'day' => '2027-05-13', 'starts_at' => '09:00', 'ends_at' => '10:00',
            'type' => 'keynote', 'title' => ['fr' => 'Plénière'], ...$overrides,
        ];

        $this->actingAs($user)
            ->put(editorUrl($conference, 'programme'), ['special_sessions' => [], 'sessions' => [
                $session(['day' => '2027-05-20']),
                $session(['ends_at' => '08:00']),
            ]])
            ->assertSessionHasErrors(['sessions.0.day', 'sessions.1.ends_at']);

        $this->actingAs($user)
            ->put(editorUrl($conference, 'programme'), ['special_sessions' => [], 'sessions' => [$session([])]])
            ->assertSessionHasNoErrors();
        expect($conference->sessions()->count())->toBe(1);
    });

    test('dates cannot move away from scheduled sessions', function () {
        [$conference, $user] = editableConference(['starts_on' => '2027-05-13', 'ends_on' => '2027-05-15']);
        $conference->sessions()->create([
            'day' => '2027-05-15', 'starts_at' => '09:00', 'ends_at' => '10:00',
            'type' => 'session', 'title' => ['fr' => 'S'],
        ]);

        $this->actingAs($user)->put(editorUrl($conference, 'dates'), [
            'submission_deadline' => '2027-01-31',
            'notification_date' => '2027-03-15',
            'final_version_deadline' => '2027-04-10',
            'starts_on' => '2027-05-13',
            'ends_on' => '2027-05-14',
        ])->assertSessionHasErrors('starts_on');
    });

    test('a conference slug must be unique within its establishment only', function () {
        [$conference, $user] = editableConference();
        $conference->establishment->conferences()->save(Conference::factory()->make(['slug' => 'sibling']));
        Conference::factory()->create(['slug' => 'elsewhere']);

        $payload = fn (string $slug) => [
            'acronym' => 'A', 'slug' => $slug, 'locales' => ['fr'], 'default_locale' => 'fr',
            'accent_color' => '#0F5B6E', 'name' => ['fr' => 'Nom'],
        ];

        $this->actingAs($user)->put(editorUrl($conference, 'general'), $payload('sibling'))
            ->assertSessionHasErrors('slug');
        $this->actingAs($user)->put(editorUrl($conference, 'general'), $payload('elsewhere'))
            ->assertSessionHasNoErrors();
    });
});

describe('publication', function () {
    test('a conference cannot be published before its required items are done', function () {
        [$conference, $user] = editableConference();

        $this->actingAs($user)->post(editorUrl($conference, 'publication'));

        expect($conference->fresh()->status)->toBe(ConferenceStatus::Draft);
    });

    test('publishing and unpublishing toggle public visibility', function () {
        [$conference, $user] = editableConference();
        $conference->topics()->create(['name' => ['fr' => 'Thème']]);
        $conference->fees()->create(['category' => FeeCategory::Student, 'amount' => 100]);
        $public = '/'.$conference->establishment->slug.'/'.$conference->slug;

        $this->get($public)->assertNotFound();

        $this->actingAs($user)->post(editorUrl($conference, 'publication'));
        expect($conference->fresh()->status)->toBe(ConferenceStatus::Published);
        auth()->logout();
        $this->get($public)->assertOk();

        $this->actingAs($user)->delete(editorUrl($conference, 'publication'));
        expect($conference->fresh()->status)->toBe(ConferenceStatus::Draft);
    });
});
