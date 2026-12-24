<?php

use App\Http\Controllers\CertificateController;
use App\Http\Controllers\Conference\RegistrationController;
use App\Http\Controllers\Conference\SubmissionController;
use App\Http\Controllers\ConferenceSiteController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\PlatformController;
use App\Http\Controllers\RegistrationFileController;
use App\Http\Controllers\Reviews\ReviewController;
use App\Http\Controllers\SubmissionFileController;
use App\Http\Middleware\ResolveConference;
use App\Http\Middleware\UseLocale;
use App\Rules\AvailableSlug;
use Illuminate\Support\Facades\Route;

// The platform's own public pages, in French for now.
Route::middleware(UseLocale::class.':fr')->controller(PlatformController::class)->group(function () {
    Route::get('/', 'home')->name('home');
    Route::get('conferences', 'conferences')->name('conferences.index');
});

Route::middleware(['auth', 'verified', UseLocale::class.':fr'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Reviewer space, across every conference the user reviews for.
    Route::get('reviews', [ReviewController::class, 'index'])->name('reviews.index');
    Route::get('reviews/{review}', [ReviewController::class, 'show'])->whereNumber('review')->name('reviews.show');
    Route::put('reviews/{review}', [ReviewController::class, 'update'])->whereNumber('review')->name('reviews.update');

    Route::post('reviews/{review}/decline', [ReviewController::class, 'decline'])->whereNumber('review')->name('reviews.decline');

    Route::post('invitations/{token}', [InvitationController::class, 'accept'])->name('invitations.accept');
});

// Open to guests: declining an invitation must not require an account, and
// anyone holding a certificate can check it.
Route::middleware(UseLocale::class.':fr')->group(function () {
    Route::get('invitations/{token}', [InvitationController::class, 'show'])->name('invitations.show');
    Route::post('invitations/{token}/decline', [InvitationController::class, 'decline'])
        ->middleware('throttle:10,1')
        ->name('invitations.decline');

    Route::middleware('throttle:60,1')->where(['code' => '[a-z0-9]{20}'])->group(function () {
        Route::get('certificates/{code}', [CertificateController::class, 'show'])->name('certificates.show');
        Route::get('certificates/{code}/pdf', [CertificateController::class, 'pdf'])->name('certificates.pdf');
    });
});

// Papers are private files; the controller checks who may read them.
Route::get('files/submissions/{submission}/{version}', SubmissionFileController::class)
    ->middleware('auth')
    ->whereNumber('submission')
    ->where('version', 'paper|final|copyright|v[0-9]+')
    ->name('submissions.file');
Route::get('files/submissions/{submission}/annexes/{annex}', [SubmissionFileController::class, 'annex'])
    ->middleware('auth')
    ->whereNumber(['submission', 'annex'])
    ->scopeBindings()
    ->name('submissions.annex');
Route::get('files/registrations/{registration}/{kind}', RegistrationFileController::class)
    ->middleware('auth')
    ->whereNumber('registration')
    ->whereIn('kind', ['student', 'member'])
    ->name('registrations.file');

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';

/*
| Public conference sites. Keep this group last: its two slugs match any
| two-segment path, so application routes must be registered before it.
*/
Route::prefix('{establishment}/{conference}')
    ->where(['establishment' => AvailableSlug::PATTERN, 'conference' => AvailableSlug::PATTERN])
    ->middleware(ResolveConference::class)
    ->name('conference.')
    ->controller(ConferenceSiteController::class)
    ->group(function () {
        Route::get('/', 'home')->name('home');
        Route::get('programme', 'programme')->name('programme');
        Route::get('fees', 'fees')->name('fees');
        Route::get('committees', 'committees')->name('committees');
        Route::get('city', 'city')->name('city');
        Route::get('speakers', 'speakers')->name('speakers');
        Route::get('guidelines', 'guidelines')->name('guidelines');
        Route::get('documents/{document}', 'document')->whereIn('document', ['template', 'copyright'])->name('documents.show');

        Route::middleware(['auth', 'verified'])->controller(RegistrationController::class)->group(function () {
            Route::get('register', 'show')->name('register');
            Route::post('register', 'store')->name('register.store');
            Route::delete('register/{registration}', 'cancel')->whereNumber('registration')->name('register.cancel');
        });

        // The author's space, in the conference's language.
        Route::middleware(['auth', 'verified'])
            ->controller(SubmissionController::class)
            ->whereNumber('submission')
            ->group(function () {
                Route::get('submit', 'create')->name('submit');
                Route::get('submissions', 'index')->name('submissions.index');
                Route::post('submissions', 'store')->name('submissions.store');
                Route::get('submissions/{submission}', 'show')->name('submissions.show');
                Route::get('submissions/{submission}/edit', 'edit')->name('submissions.edit');
                // POST, not PUT: PHP only reads uploaded files from a POST.
                Route::post('submissions/{submission}', 'update')->name('submissions.update');
                Route::post('submissions/{submission}/revision', 'revise')->name('submissions.revise');
                Route::post('submissions/{submission}/copyright', 'uploadCopyright')->name('submissions.copyright');
                Route::post('submissions/{submission}/withdraw', 'withdraw')->name('submissions.withdraw');
                Route::post('submissions/{submission}/final', 'uploadFinal')->name('submissions.final');
            });
    });
