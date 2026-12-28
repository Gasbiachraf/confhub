<?php

use App\Enums\CertificateType;
use App\Enums\ConferenceRole;
use App\Enums\RegistrationStatus;
use App\Enums\SubmissionStatus;
use App\Models\Certificate;
use App\Models\Conference;
use App\Models\ConferenceInvitation;
use App\Models\User;
use App\Notifications\BulkMessage;
use App\Notifications\ConferenceMail;
use App\Support\Pdf\PdfPages;
use App\Support\Spreadsheet;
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

function tool(Conference $conference, string $path): string
{
    return "/admin/conferences/{$conference->id}/{$path}";
}

/** An invitation whose token is known. */
function invitationFor(Conference $conference, string $email, ConferenceRole $role, ?User $inviter = null): string
{
    $invitation = $conference->invitations()->make(['email' => $email, 'role' => $role, 'invited_by' => $inviter?->id]);
    $token = $invitation->issueToken();
    $invitation->save();

    return $token;
}

describe('co-organisers', function () {
    test('an invited colleague runs this conference and nothing else', function () {
        [$conference, $admin] = cycleConference();
        $sibling = Conference::factory()->for($conference->establishment)->create();
        $colleague = User::factory()->create(['email' => 'collegue@example.com']);

        $this->actingAs($admin)->post(tool($conference, 'team'), ['email' => 'collegue@example.com'])->assertSessionHasNoErrors();
        expect(ConferenceInvitation::sole()->role)->toBe(ConferenceRole::Organiser);
        ConferenceInvitation::sole()->delete();

        $token = invitationFor($conference, 'collegue@example.com', ConferenceRole::Organiser);
        $this->actingAs($colleague)->get(tool($conference, 'submissions'))->assertNotFound();
        $this->actingAs($colleague)->post("/invitations/{$token}")->assertRedirect(tool($conference, 'general'));

        $this->actingAs($colleague)->get(tool($conference, 'submissions'))->assertOk();
        $this->actingAs($colleague)->get(tool($sibling, 'submissions'))->assertNotFound();
        // They cannot hand out access themselves.
        $this->actingAs($colleague)->get(tool($conference, 'team'))->assertNotFound();
        $this->actingAs($colleague)->post(tool($conference, 'team'), ['email' => 'x@example.com'])->assertNotFound();
        $this->actingAs($colleague)->get('/dashboard')
            ->assertInertia(fn (Assert $page) => $page->has('organised', 1)->has('establishments', 0));

        $this->actingAs($admin)->delete(tool($conference, "team/{$colleague->id}"));
        $this->actingAs($colleague)->get(tool($conference, 'submissions'))->assertNotFound();
    });

    test('an invitation is declined without an account and the inviter is told', function () {
        [$conference, $admin] = cycleConference();
        $token = invitationFor($conference, 'expert@example.com', ConferenceRole::Reviewer, $admin);

        $this->get("/invitations/{$token}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('invitations/show')->where('signedIn', false)->where('invitation.declined', false));
        $this->post("/invitations/{$token}/decline", ['reason' => 'Pas disponible'])->assertRedirect("/invitations/{$token}");
        $this->post("/invitations/{$token}/decline");

        expect(ConferenceInvitation::sole()->decline_reason)->toBe('Pas disponible');
        Notification::assertSentToTimes($admin, ConferenceMail::class, 1);
        $this->actingAs($admin)->get(tool($conference, 'reviewers'))
            ->assertInertia(fn (Assert $page) => $page->where('invitations.0.declineReason', 'Pas disponible'));
    });
});

describe('reviewers', function () {
    test('a list is read first and invitations leave only once confirmed', function () {
        [$conference, $admin] = cycleConference();
        $member = reviewerOf($conference);
        $csv = "Nom;Prénom;E-mail;Expertise\nIdrissi;Karim;KARIM@example.com;réseaux, énergie\n"
            ."Déjà;Membre;{$member->email};\nDouble;;karim@example.com;\nCassé;;pas-une-adresse;\n";

        $this->actingAs($admin)
            ->post(tool($conference, 'reviewers/import'), ['file' => UploadedFile::fake()->createWithContent('liste.csv', $csv)])
            ->assertSessionHasNoErrors();
        expect(ConferenceInvitation::count())->toBe(0);

        $this->actingAs($admin)->get(tool($conference, 'reviewers'))->assertInertia(fn (Assert $page) => $page
            ->where('import', fn ($rows) => collect($rows)->pluck('state')->all() === ['ready', 'member', 'duplicate', 'invalid']
                && $rows[0]['name'] === 'Karim Idrissi'));

        $this->actingAs($admin)->put(tool($conference, 'reviewers/import'));
        $invitation = ConferenceInvitation::sole();
        expect($invitation->email)->toBe('karim@example.com')->and($invitation->expertise)->toBe('réseaux, énergie');

        // Confirming twice sends nothing more.
        $this->actingAs($admin)->put(tool($conference, 'reviewers/import'));
        expect(ConferenceInvitation::count())->toBe(1);
    });

    test('reviewers are imported from an Excel file, blank cells included', function () {
        [$conference, $admin] = cycleConference();
        $path = Spreadsheet::download('liste', ['Nom', 'Expertise', 'E-mail'], [
            ['Idrissi', null, 'karim@example.com'],
            ['Naciri', 'réseaux', 'salma@example.com'],
        ])->getFile()->getPathname();

        $zip = new ZipArchive;
        $zip->open($path);
        expect($zip->getFromName('xl/styles.xml'))->toContain('<b/>');
        $zip->close();

        $this->actingAs($admin)
            ->post(tool($conference, 'reviewers/import'), ['file' => UploadedFile::fake()->createWithContent('liste.xlsx', file_get_contents($path))])
            ->assertSessionHasNoErrors();
        unlink($path);

        $this->actingAs($admin)->get(tool($conference, 'reviewers'))->assertInertia(fn (Assert $page) => $page
            ->where('import', fn ($rows) => collect($rows)->map(fn ($row) => [$row['name'], $row['email'], $row['expertise'], $row['state']])->all() === [
                ['Idrissi', 'karim@example.com', '', 'ready'],
                ['Naciri', 'salma@example.com', 'réseaux', 'ready'],
            ])
            ->etc());
    });

    test('a small Excel file that unpacks to too much is refused', function () {
        [$conference, $admin] = cycleConference();
        $path = tempnam(sys_get_temp_dir(), 'bomb');
        $zip = new ZipArchive;
        $zip->open($path, ZipArchive::OVERWRITE);
        $zip->addFromString('xl/worksheets/sheet1.xml', str_repeat('0', 21_000_000));
        $zip->close();

        $this->actingAs($admin)
            ->post(tool($conference, 'reviewers/import'), ['file' => UploadedFile::fake()->createWithContent('liste.xlsx', file_get_contents($path))])
            ->assertSessionHasErrors('file');
        unlink($path);
    });

    test('experts come first and colleagues of an author are flagged', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference, null, ['title' => 'Détection d’anomalies', 'authors' => [
            ['name' => 'A', 'email' => 'a@univ.example', 'affiliation' => 'FST Tanger'],
        ]]);
        $plain = reviewerOf($conference);
        $expert = reviewerOf($conference);
        $expert->update(['expertise' => 'botanique, detection d\'anomalies']);
        $plain->update(['affiliation' => 'fst tanger']);

        $this->actingAs($admin)->get(adminSubmissionUrl($conference, $paper))->assertInertia(fn (Assert $page) => $page
            ->where('candidates.0.id', $expert->id)
            ->where('candidates.0.matches', ["detection d'anomalies"])
            ->where('candidates.0.sameInstitution', false)
            ->where('candidates.1.sameInstitution', true));
    });

    test('a reviewer declines a paper and the person who assigned it is told', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference);
        $reviewer = reviewerOf($conference);
        $this->actingAs($admin)->post(adminSubmissionUrl($conference, $paper, '/reviews'), ['user_id' => $reviewer->id, 'due_on' => '2027-03-01']);
        $review = $paper->reviews()->sole();

        $this->actingAs(User::factory()->create())->post("/reviews/{$review->id}/decline", ['reason' => 'Intrus'])->assertNotFound();
        $this->actingAs($reviewer)->post("/reviews/{$review->id}/decline", ['reason' => 'Conflit d’intérêts'])->assertRedirect('/reviews');

        expect($review->fresh()->decline_reason)->toBe('Conflit d’intérêts');
        Notification::assertSentTo($admin, ConferenceMail::class, fn (ConferenceMail $mail) => $mail->key === 'review_declined');
        $this->actingAs($reviewer)->put("/reviews/{$review->id}", reviewPayload())->assertNotFound();
    });

    test('a review needs every criterion', function () {
        [$conference] = cycleConference();
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::UnderReview]);
        $reviewer = reviewerOf($conference);
        $review = $paper->reviews()->create(['user_id' => $reviewer->id, 'due_on' => '2027-03-01']);

        $this->actingAs($reviewer)
            ->put("/reviews/{$review->id}", reviewPayload(['criteria' => ['originality' => 6, 'quality' => 4], 'confidence' => null]))
            ->assertSessionHasErrors(['criteria.originality', 'criteria.clarity', 'criteria.significance', 'confidence']);
    });
});

describe('the paper list', function () {
    test('search ignores accents and combines with filters', function () {
        [$conference, $admin] = cycleConference();
        submittedPaper($conference, null, ['title' => 'Énergie solaire', 'tags' => ['prix']]);
        submittedPaper($conference, null, ['title' => 'Énergie éolienne']);
        submittedPaper($conference, null, ['title' => 'Botanique', 'authors' => [['name' => 'Zoé Énergie', 'email' => 'z@example.com', 'affiliation' => null]]]);
        $found = function (string $query, array $numbers) use ($conference, $admin) {
            $this->actingAs($admin)->get(tool($conference, "submissions?{$query}"))
                ->assertInertia(fn (Assert $page) => $page->where('submissions', fn ($rows) => collect($rows)->pluck('number')->sort()->values()->all() === $numbers));
        };

        $found('q=energie', [1, 2, 3]);
        $found('q=energie+solaire', [1]);
        $found('q=%232', [2]);
        $found('tag=prix', [1]);
        $found('q=energie&status=accepted', []);
    });

    test('the export is an Excel file of the filtered papers, and formulas stay text', function () {
        [$conference, $admin] = cycleConference();
        submittedPaper($conference, null, ['title' => '=HYPERLINK("http://evil.example")']);
        submittedPaper($conference, null, ['title' => 'Autre']);

        $response = $this->actingAs($admin)->get(tool($conference, 'submissions/export?q=evil'))->assertDownload();
        $zip = new ZipArchive;
        $zip->open($response->baseResponse->getFile()->getPathname());
        $sheet = $zip->getFromName('xl/worksheets/sheet1.xml').$zip->getFromName('xl/sharedStrings.xml');

        expect($sheet)->toContain('HYPERLINK')->not->toContain('<f>')->not->toContain('Autre');
    });

    test('organisers tag papers and add one for an author', function () {
        [$conference, $admin] = cycleConference();
        $paper = submittedPaper($conference);
        $author = User::factory()->create(['email' => 'auteur@example.com']);

        $this->actingAs($admin)->put(adminSubmissionUrl($conference, $paper, '/tags'), ['tags' => [' prix ', 'prix', 'à revoir']]);
        expect($paper->fresh()->tags)->toBe(['prix', 'à revoir']);

        // Even after the deadline, but only for an existing account.
        $this->travelTo('2027-02-10');
        $payload = paperPayload($conference, ['originality' => null]);
        $this->actingAs($admin)->post(tool($conference, 'submissions'), [...$payload, 'author_email' => 'inconnu@example.com'])->assertSessionHasErrors('author_email');
        $this->actingAs($admin)->post(tool($conference, 'submissions'), [...$payload, 'author_email' => 'Auteur@example.com'])->assertSessionHasNoErrors();

        $added = $conference->submissions()->where('user_id', $author->id)->sole();
        expect($added->originality_accepted_at)->toBeNull()->and($added->number)->toBe(2);
    });
});

describe('group emails', function () {
    test('each author gets their own paper in the message', function () {
        [$conference, $admin] = cycleConference();
        $accepted = submittedPaper($conference, null, ['title' => 'Retenu', 'status' => SubmissionStatus::Accepted]);
        $refused = submittedPaper($conference, null, ['status' => SubmissionStatus::Rejected]);
        $message = ['audience' => 'accepted_authors', 'subject' => 'Article {numero}', 'body' => 'Bonjour {nom}, « {titre} »'];

        $this->actingAs($admin)->post(tool($conference, 'emails/preview'), $message)->assertSessionHasNoErrors();
        Notification::assertNothingSent();

        $this->actingAs($admin)->post(tool($conference, 'emails'), $message)->assertSessionHasNoErrors();
        Notification::assertSentTo($accepted->user, BulkMessage::class, function (BulkMessage $mail) use ($accepted) {
            return $mail->subject === 'Article 1'
                && str_contains((string) $mail->toMail($accepted->user)->render(), "Bonjour {$accepted->user->name}, « Retenu »");
        });
        Notification::assertNotSentTo($refused->user, BulkMessage::class);
        expect($conference->bulkEmails()->sole()->recipients)->toBe(1);
    });

    test('a misspelt variable or an empty group sends nothing', function () {
        [$conference, $admin] = cycleConference();
        submittedPaper($conference);

        $this->actingAs($admin)->post(tool($conference, 'emails'), ['audience' => 'all_authors', 'subject' => 'S', 'body' => '{tite}'])->assertSessionHasErrors('body');
        $this->actingAs($admin)->post(tool($conference, 'emails'), ['audience' => 'registered', 'subject' => 'S', 'body' => 'B'])->assertSessionHasErrors('audience');
        Notification::assertNothingSent();
    });

    test('templates belong to their conference', function () {
        [$conference, $admin] = cycleConference();
        [$other] = cycleConference();
        $foreign = $other->emailTemplates()->create(['name' => 'N', 'subject' => 'S', 'body' => 'B']);

        $this->actingAs($admin)->post(tool($conference, 'emails/templates'), ['name' => 'Rappel', 'subject' => 'S', 'body' => 'B']);
        expect($conference->emailTemplates()->count())->toBe(1);
        $this->actingAs($admin)->delete(tool($conference, "emails/templates/{$foreign->id}"))->assertNotFound();
    });
});

describe('programme', function () {
    test('sessions are built per special session and topic, around what is planned', function () {
        [$conference, $admin] = cycleConference();
        $special = $conference->specialSessions()->create(['title' => ['fr' => 'Spéciale']]);
        $conference->sessions()->create(['day' => '2027-05-13', 'starts_at' => '09:00', 'ends_at' => '10:00', 'type' => 'keynote', 'title' => ['fr' => 'Plénière']]);

        foreach (range(1, 3) as $n) {
            submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted, 'title' => "Article {$n}"]);
        }
        submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted, 'special_session_id' => $special->id]);
        submittedPaper($conference, null, ['status' => SubmissionStatus::Rejected]);

        $this->actingAs($admin)->post(tool($conference, 'schedule'), [
            'day' => '2027-05-13', 'starts_at' => '09:00', 'ends_at' => '11:00', 'minutes' => 20, 'per_session' => 2, 'pause' => 0,
        ])->assertSessionHasNoErrors();

        $built = $conference->sessions()->where('type', 'session')->with('papers')->get();
        expect($built->map(fn ($session) => [
            $session->day->toDateString(), substr($session->starts_at, 0, 5), substr($session->ends_at, 0, 5), $session->translate('title'), $session->papers->pluck('number')->all(),
        ])->all())->toBe([
            ['2027-05-13', '10:00', '10:20', 'Spéciale', [4]],
            ['2027-05-13', '10:20', '11:00', 'Données (1/2)', [1, 2]],
            ['2027-05-14', '09:00', '09:20', 'Données (2/2)', [3]],
        ]);

        $this->get($conference->path().'/programme')
            ->assertInertia(fn (Assert $page) => $page->where('days.0.sessions.1.papers.0.authors', fn ($authors) => $authors !== ''));

        expect($built[0]->special_session_id)->toBe($special->id)->and($built[1]->special_session_id)->toBeNull();

        $paper = $conference->submissions()->where('number', 1)->sole();
        $this->actingAs($admin)->put(adminSubmissionUrl($conference, $paper, '/session'), ['session_id' => null]);
        expect($paper->fresh()->programme_session_id)->toBeNull();
    });
});

describe('certificates', function () {
    test('they are issued once, open from their code and can be revoked', function () {
        [$conference, $admin] = cycleConference(['signatory_name' => 'Pr. Bennani']);
        $paper = submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted, 'title' => 'Un titre avec des accents : éàü']);
        submittedPaper($conference, null, ['status' => SubmissionStatus::Rejected]);

        $this->actingAs($admin)->post(tool($conference, 'certificates'), ['type' => 'author']);
        $this->actingAs($admin)->post(tool($conference, 'certificates'), ['type' => 'author']);
        $certificate = Certificate::sole();
        expect($certificate->email)->toBe($paper->user->email)->and($certificate->type)->toBe(CertificateType::Author);

        auth()->logout();
        $page = $this->get("/certificates/{$certificate->code}")->assertOk();
        $page->assertInertia(fn (Assert $page) => $page->component('certificates/show')->where('certificate.valid', true));
        expect($page->getContent())->not->toContain($certificate->email);

        $pdf = $this->get("/certificates/{$certificate->code}/pdf")->assertOk()->getContent();
        expect($pdf)->toStartWith('%PDF');
        $this->get('/certificates/'.str_repeat('a', 20))->assertNotFound();

        $this->actingAs($admin)->put(tool($conference, "certificates/{$certificate->id}"));
        $this->get("/certificates/{$certificate->code}")->assertInertia(fn (Assert $page) => $page->where('certificate.valid', false));
        $this->get("/certificates/{$certificate->code}/pdf")->assertStatus(410);
    });

    test('only people who came get a participant certificate', function () {
        [$conference, $admin] = cycleConference();
        $register = fn (int $number, array $attributes) => $conference->registrations()->create([
            'user_id' => User::factory()->create()->id, 'number' => $number, 'name' => "P{$number}", 'category' => 'researcher',
            'attendance' => 'in_person', 'currency' => 'MAD', 'base_amount' => 1, 'total_amount' => 1, 'locale' => 'fr', ...$attributes,
        ]);
        $register(1, ['status' => RegistrationStatus::Confirmed, 'attended_at' => now()]);
        $register(2, ['status' => RegistrationStatus::Confirmed]);
        $register(3, ['status' => RegistrationStatus::Pending]);

        $this->actingAs($admin)->post(tool($conference, 'certificates'), ['type' => 'participant']);

        expect(Certificate::pluck('name')->all())->toBe(['P1']);
    });
});

describe('proceedings', function () {
    test('the books are real PDFs and the archive holds the final versions', function () {
        [$conference, $admin] = cycleConference();
        Storage::disk('local')->put('final.pdf', pdfContent(3));
        submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted, 'final_file_path' => 'final.pdf', 'final_pages' => 3]);
        // A file FPDI cannot open still has its place.
        Storage::disk('local')->put('broken.pdf', '%PDF-1.5 not readable');
        submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted, 'final_file_path' => 'broken.pdf']);
        submittedPaper($conference, null, ['status' => SubmissionStatus::Accepted]);

        $this->actingAs($admin)->get(tool($conference, 'proceedings'))
            ->assertInertia(fn (Assert $page) => $page->where('papers', fn ($papers) => collect($papers)->pluck('state')->all() === ['ready', 'manual', 'missing']));

        foreach (['abstracts' => 2, 'proceedings' => 5] as $document => $pages) {
            $pdf = $this->actingAs($admin)->get(tool($conference, "proceedings/{$document}"))->assertOk()->getContent();
            $path = tempnam(sys_get_temp_dir(), 'pdf');
            file_put_contents($path, $pdf);
            expect(PdfPages::count($path))->toBeGreaterThanOrEqual($pages);
            unlink($path);
        }

        $archive = $this->actingAs($admin)->get(tool($conference, 'proceedings/finals'))->assertDownload();
        $zip = new ZipArchive;
        $zip->open($archive->baseResponse->getFile()->getPathname());
        // Two papers and the list that names them.
        expect($zip->numFiles)->toBe(3);
    });

    test('outsiders reach none of these tools', function (string $method, string $path) {
        [$conference] = cycleConference();

        $this->actingAs(User::factory()->create())->{$method}(tool($conference, $path))->assertNotFound();
    })->with([
        ['get', 'submissions/export'], ['get', 'registrations'], ['get', 'registrations/export'], ['get', 'emails'], ['post', 'emails'],
        ['get', 'certificates'], ['post', 'certificates'], ['get', 'proceedings/finals'], ['post', 'schedule'], ['post', 'reviewers/import'],
        ['get', 'documents/signature'],
    ]);
});

test('organiser documents: the template is public, the signature is not', function () {
    [$conference, $admin] = cycleConference();

    $this->actingAs($admin)->post(tool($conference, 'documents/template'), ['file' => UploadedFile::fake()->create('run.exe', 5)])->assertSessionHasErrors('file');
    $this->actingAs($admin)->post(tool($conference, 'documents/template'), ['file' => UploadedFile::fake()->create('modele.docx', 5)])->assertSessionHasNoErrors();
    $this->actingAs($admin)->post(tool($conference, 'documents/signature'), ['file' => UploadedFile::fake()->image('sig.png')])->assertSessionHasNoErrors();

    auth()->logout();
    $this->get($conference->path().'/documents/template')->assertOk()->assertDownload('modele.docx');
    $this->get($conference->path().'/documents/signature')->assertNotFound();
    $this->get($conference->path().'/guidelines')->assertInertia(fn (Assert $page) => $page->component('conference/guidelines')->where('rules.templateName', 'modele.docx'));
});

test('speakers, partners and collaborators are saved and shown', function () {
    [$conference, $admin] = cycleConference();

    $this->actingAs($admin)->put(tool($conference, 'highlights'), [
        'speakers' => [['name' => 'Pr. X', 'talk_title' => ['fr' => 'Exposé']]],
        'partners' => [
            ['name' => 'IEEE', 'kind' => 'technical', 'website' => 'https://example.com'],
            ['name' => 'Laboratoire Z', 'kind' => 'collaborator'],
        ],
    ])->assertSessionHasNoErrors();
    $this->actingAs($admin)->put(tool($conference, 'highlights'), [
        'speakers' => [], 'partners' => [['name' => 'X', 'kind' => 'technical', 'website' => 'javascript:alert(1)']],
    ])->assertSessionHasErrors('partners.0.website');

    $this->get($conference->path())->assertInertia(fn (Assert $page) => $page->has('speakers', 1));
    $this->get($conference->path().'/speakers')->assertInertia(fn (Assert $page) => $page->component('conference/speakers')->where('speakers.0.talkTitle', 'Exposé'));

    // Partners are part of the layout, so every page of the site has them.
    foreach (['', '/fees', '/city', '/programme'] as $path) {
        $this->get($conference->path().$path)->assertInertia(fn (Assert $page) => $page
            ->has('conference.partners', 2)
            ->where('conference.partners.1.kind', 'collaborator'));
    }
});

test('special sessions are saved with the programme and placed in it', function () {
    [$conference, $admin] = cycleConference();
    $slot = fn (array $overrides = []) => [
        'day' => '2027-05-13', 'starts_at' => '09:00', 'ends_at' => '10:00', 'type' => 'session', 'title' => ['fr' => 'Créneau'], ...$overrides,
    ];
    $save = fn (array $specials, array $slots) => $this->actingAs($admin)->put(tool($conference, 'programme'), [
        'special_sessions' => $specials, 'sessions' => $slots,
    ]);

    $save([['title' => ['fr' => '']]], [])->assertSessionHasErrors('special_sessions.0.title.fr');
    $save([['title' => ['fr' => 'Spéciale'], 'chair' => 'Dr. Y']], [])->assertSessionHasNoErrors();
    $special = $conference->specialSessions()->sole();
    $row = ['id' => $special->id, 'title' => ['fr' => 'Spéciale'], 'chair' => 'Dr. Y'];

    $save([$row], [
        $slot(['special_session_id' => $special->id]),
        $slot(['special_session_id' => $special->id, 'type' => 'break', 'starts_at' => '10:00', 'ends_at' => '10:30']),
        $slot(['type' => 'workshop', 'starts_at' => '11:00', 'ends_at' => '12:00']),
    ])->assertSessionHasNoErrors();

    $this->get($conference->path().'/programme')->assertInertia(fn (Assert $page) => $page
        ->has('specialSessions', 1)
        ->where('specialSessions.0.chair', 'Dr. Y')
        // A break never hosts a special session.
        ->has('specialSessions.0.slots', 1)
        ->where('specialSessions.0.slots.0.startsAt', '09:00')
        ->where('days.0.sessions.0.specialSessionId', $special->id)
        ->where('days.0.sessions.2.specialSessionId', null));

    // Removing it keeps the slot, as an ordinary session.
    $kept = $conference->sessions()->first();
    $save([], [$slot(['id' => $kept->id, 'special_session_id' => $special->id])])->assertSessionHasNoErrors();
    expect($conference->specialSessions()->count())->toBe(0)
        ->and($kept->fresh()->special_session_id)->toBeNull();
});

test('a slot cannot be linked to a special session of another conference', function () {
    [$conference, $admin] = cycleConference();
    [$other] = cycleConference();
    $foreign = $other->specialSessions()->create(['title' => ['fr' => 'Ailleurs']]);

    $this->actingAs($admin)->put(tool($conference, 'programme'), [
        'special_sessions' => [['id' => $foreign->id, 'title' => ['fr' => 'Détournée']]],
        'sessions' => [['day' => '2027-05-13', 'starts_at' => '09:00', 'ends_at' => '10:00', 'type' => 'session', 'title' => ['fr' => 'S'], 'special_session_id' => $foreign->id]],
    ])->assertSessionHasNoErrors();

    expect($conference->sessions()->sole()->special_session_id)->toBeNull()
        ->and($foreign->fresh()->translate('title', 'fr'))->toBe('Ailleurs');
});

test('the home page invites to visit the host city', function () {
    [$conference] = cycleConference(['city_name' => ['fr' => 'Tanger'], 'city_description' => ['fr' => 'Une ville sur le détroit.']]);
    $conference->monuments()->create(['name' => ['fr' => 'La kasbah']]);

    $this->get($conference->path())->assertInertia(fn (Assert $page) => $page
        ->where('cityDescription', 'Une ville sur le détroit.')
        ->has('monuments', 1)
        ->where('monuments.0.name', 'La kasbah'));
});
