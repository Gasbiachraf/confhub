<?php

use App\Http\Controllers\Admin\ConferenceController;
use App\Http\Controllers\Admin\Editor\AssignmentsController;
use App\Http\Controllers\Admin\Editor\CertificatesController;
use App\Http\Controllers\Admin\Editor\CityController;
use App\Http\Controllers\Admin\Editor\CommitteesController;
use App\Http\Controllers\Admin\Editor\DatesController;
use App\Http\Controllers\Admin\Editor\DecisionsController;
use App\Http\Controllers\Admin\Editor\DocumentsController;
use App\Http\Controllers\Admin\Editor\EmailsController;
use App\Http\Controllers\Admin\Editor\FeesController;
use App\Http\Controllers\Admin\Editor\GeneralController;
use App\Http\Controllers\Admin\Editor\HighlightsController;
use App\Http\Controllers\Admin\Editor\ImagesController;
use App\Http\Controllers\Admin\Editor\ProceedingsController;
use App\Http\Controllers\Admin\Editor\ProgrammeController;
use App\Http\Controllers\Admin\Editor\PublicationController;
use App\Http\Controllers\Admin\Editor\RegistrationsController;
use App\Http\Controllers\Admin\Editor\ReviewersController;
use App\Http\Controllers\Admin\Editor\RulesController;
use App\Http\Controllers\Admin\Editor\ScheduleController;
use App\Http\Controllers\Admin\Editor\SubmissionsController;
use App\Http\Controllers\Admin\Editor\TeamController;
use App\Http\Controllers\Admin\Editor\TopicsController;
use App\Http\Controllers\Admin\EstablishmentController;
use App\Http\Middleware\UseLocale;
use App\Models\Conference;
use Illuminate\Support\Facades\Route;

/*
| Establishment back office. Conferences are addressed by id here; the
| "update" policy answers 404 to anyone who does not organise the conference.
*/
Route::middleware(['auth', 'verified', UseLocale::class.':fr'])->prefix('admin')->name('admin.')->group(function () {
    Route::post('establishments', [EstablishmentController::class, 'store'])->name('establishments.store');

    Route::get('conferences/create', [ConferenceController::class, 'create'])->name('conferences.create');
    Route::post('conferences', [ConferenceController::class, 'store'])->name('conferences.store');

    Route::prefix('conferences/{conference}')
        ->whereNumber('conference')
        ->middleware('can:update,conference')
        ->name('conferences.')
        ->group(function () {
            Route::get('/', fn (Conference $conference) => to_route('admin.conferences.general.edit', $conference))
                ->name('edit');

            $sections = [
                'general' => GeneralController::class,
                'dates' => DatesController::class,
                'topics' => TopicsController::class,
                'fees' => FeesController::class,
                'committees' => CommitteesController::class,
                'programme' => ProgrammeController::class,
                'city' => CityController::class,
                'highlights' => HighlightsController::class,
                'rules' => RulesController::class,
                'certificates' => CertificatesController::class,
            ];

            foreach ($sections as $section => $controller) {
                Route::get($section, [$controller, 'edit'])->name("{$section}.edit");
                Route::put($section, [$controller, 'update'])->name("{$section}.update");
            }

            Route::post('cover', [ImagesController::class, 'storeCover'])->name('cover.store');
            Route::delete('cover', [ImagesController::class, 'destroyCover'])->name('cover.destroy');
            Route::whereIn('document', ['template', 'copyright', 'signature'])->group(function () {
                Route::get('documents/{document}', [DocumentsController::class, 'show'])->name('documents.show');
                Route::post('documents/{document}', [DocumentsController::class, 'store'])->name('documents.store');
                Route::delete('documents/{document}', [DocumentsController::class, 'destroy'])->name('documents.destroy');
            });

            Route::scopeBindings()->whereNumber(['monument', 'speaker', 'partner'])->group(function () {
                Route::post('speakers/{speaker}/image', [ImagesController::class, 'storeSpeaker'])->name('speakers.image.store');
                Route::delete('speakers/{speaker}/image', [ImagesController::class, 'destroySpeaker'])->name('speakers.image.destroy');
                Route::post('partners/{partner}/image', [ImagesController::class, 'storePartner'])->name('partners.image.store');
                Route::delete('partners/{partner}/image', [ImagesController::class, 'destroyPartner'])->name('partners.image.destroy');
                Route::post('monuments/{monument}/image', [ImagesController::class, 'storeMonument'])->name('monuments.image.store');
                Route::delete('monuments/{monument}/image', [ImagesController::class, 'destroyMonument'])->name('monuments.image.destroy');
            });

            Route::get('publication', [PublicationController::class, 'edit'])->name('publication.edit');
            Route::post('publication', [PublicationController::class, 'store'])->name('publication.store');
            Route::delete('publication', [PublicationController::class, 'destroy'])->name('publication.destroy');

            // Call for papers. Child ids are bound through the conference's
            // relations (scoped bindings), so foreign ids are a 404.
            Route::get('submissions', [SubmissionsController::class, 'index'])->name('submissions.index');
            Route::post('submissions', [SubmissionsController::class, 'store'])->name('submissions.store');
            Route::get('submissions/create', [SubmissionsController::class, 'create'])->name('submissions.create');
            Route::get('submissions/export', [SubmissionsController::class, 'export'])->name('submissions.export');
            Route::get('reviewers', [ReviewersController::class, 'edit'])->name('reviewers.edit');
            Route::post('reviewers', [ReviewersController::class, 'invite'])->name('reviewers.store');
            Route::put('reviewers/mode', [ReviewersController::class, 'updateMode'])->name('reviewers.mode');
            Route::post('reviewers/import', [ReviewersController::class, 'previewImport'])->name('reviewers.import.preview');
            Route::put('reviewers/import', [ReviewersController::class, 'confirmImport'])->name('reviewers.import.confirm');
            Route::delete('reviewers/import', [ReviewersController::class, 'cancelImport'])->name('reviewers.import.cancel');

            Route::get('schedule', [ScheduleController::class, 'edit'])->name('schedule.edit');
            Route::post('schedule', [ScheduleController::class, 'build'])->name('schedule.build');

            Route::get('registrations', [RegistrationsController::class, 'index'])->name('registrations.index');
            Route::get('registrations/export', [RegistrationsController::class, 'export'])->name('registrations.export');

            Route::get('emails', [EmailsController::class, 'edit'])->name('emails.edit');
            Route::post('emails', [EmailsController::class, 'send'])->middleware('throttle:10,1')->name('emails.send');
            Route::post('emails/preview', [EmailsController::class, 'preview'])->name('emails.preview');
            Route::post('emails/templates', [EmailsController::class, 'storeTemplate'])->name('emails.templates.store');

            Route::post('certificates', [CertificatesController::class, 'issue'])->name('certificates.issue');

            Route::get('proceedings', [ProceedingsController::class, 'edit'])->name('proceedings.edit');
            Route::get('proceedings/{document}', [ProceedingsController::class, 'download'])
                ->whereIn('document', ['abstracts', 'proceedings', 'finals'])
                ->name('proceedings.download');

            // The team belongs to the establishment, not to co-organisers.
            Route::middleware('can:manageTeam,conference')->group(function () {
                Route::get('team', [TeamController::class, 'edit'])->name('team.edit');
                Route::post('team', [TeamController::class, 'invite'])->name('team.store');
                Route::scopeBindings()->whereNumber(['organiser', 'invitation'])->group(function () {
                    Route::delete('team/{organiser}', [TeamController::class, 'remove'])->name('team.destroy');
                    Route::delete('team/invitations/{invitation}', [TeamController::class, 'revoke'])->name('team.invitations.destroy');
                });
            });

            Route::scopeBindings()
                ->whereNumber(['submission', 'review', 'reviewer', 'invitation', 'registration', 'certificate', 'emailTemplate'])
                ->group(function () {
                    Route::get('submissions/{submission}', [SubmissionsController::class, 'show'])->name('submissions.show');
                    Route::post('submissions/{submission}/reviews', [AssignmentsController::class, 'store'])->name('submissions.reviews.store');
                    Route::put('submissions/{submission}/reviews/{review}', [AssignmentsController::class, 'update'])->name('submissions.reviews.update');
                    Route::post('submissions/{submission}/reviews/{review}/remind', [AssignmentsController::class, 'remind'])->name('submissions.reviews.remind');
                    Route::delete('submissions/{submission}/reviews/{review}', [AssignmentsController::class, 'destroy'])->name('submissions.reviews.destroy');
                    Route::post('submissions/{submission}/decision', [DecisionsController::class, 'store'])->name('submissions.decision');
                    Route::put('submissions/{submission}/revision', [DecisionsController::class, 'extendRevision'])->name('submissions.revision.update');
                    Route::put('submissions/{submission}/copyright', [DecisionsController::class, 'copyright'])->name('submissions.copyright.update');
                    Route::put('submissions/{submission}/tags', [SubmissionsController::class, 'updateTags'])->name('submissions.tags.update');
                    Route::put('submissions/{submission}/session', [ScheduleController::class, 'assign'])->name('submissions.session.update');
                    Route::put('registrations/{registration}', [RegistrationsController::class, 'update'])->name('registrations.update');
                    Route::post('registrations/{registration}/attendance', [RegistrationsController::class, 'attendance'])->name('registrations.attendance');
                    Route::put('certificates/{certificate}', [CertificatesController::class, 'toggle'])->name('certificates.toggle');
                    Route::post('certificates/{certificate}/send', [CertificatesController::class, 'resend'])->name('certificates.resend');
                    Route::put('emails/templates/{emailTemplate}', [EmailsController::class, 'updateTemplate'])->name('emails.templates.update');
                    Route::delete('emails/templates/{emailTemplate}', [EmailsController::class, 'destroyTemplate'])->name('emails.templates.destroy');
                    Route::delete('reviewers/{reviewer}', [ReviewersController::class, 'remove'])->name('reviewers.destroy');
                    Route::delete('invitations/{invitation}', [ReviewersController::class, 'revoke'])->name('invitations.destroy');
                });
        });
});
