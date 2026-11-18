<?php

use App\Http\Controllers\Conference\SubmissionController;
use App\Http\Controllers\ConferenceSiteController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\Reviews\ReviewController;
use App\Http\Controllers\SubmissionFileController;
use App\Http\Middleware\ResolveConference;
use App\Http\Middleware\UseLocale;
use App\Models\Conference;
use App\Rules\AvailableSlug;
use App\Support\ConferencePresenter;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    // The platform's own pages are in French for now.
    app()->setLocale('fr');

    return Inertia::render('welcome', [
        'conferences' => Conference::query()
            ->where('status', 'published')
            ->with('establishment')
            ->orderBy('starts_on')
            ->get()
            ->map(fn (Conference $conference) => ConferencePresenter::summary($conference)),
    ]);
})->name('home');

Route::middleware(['auth', 'verified', UseLocale::class.':fr'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Reviewer space, across every conference the user reviews for.
    Route::get('reviews', [ReviewController::class, 'index'])->name('reviews.index');
    Route::get('reviews/{review}', [ReviewController::class, 'show'])->whereNumber('review')->name('reviews.show');
    Route::put('reviews/{review}', [ReviewController::class, 'update'])->whereNumber('review')->name('reviews.update');

    Route::get('invitations/{token}', [InvitationController::class, 'show'])->name('invitations.show');
    Route::post('invitations/{token}', [InvitationController::class, 'accept'])->name('invitations.accept');
});

// Papers are private files; the controller checks who may read them.
Route::get('files/submissions/{submission}/{version}', SubmissionFileController::class)
    ->middleware('auth')
    ->whereNumber('submission')
    ->whereIn('version', ['paper', 'final'])
    ->name('submissions.file');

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

        // The author's space, in the conference's language.
        Route::middleware(['auth', 'verified'])
            ->controller(SubmissionController::class)
            ->whereNumber('submission')
            ->group(function () {
                Route::get('submit', 'create')->name('submit');
                Route::get('submissions', 'index')->name('submissions.index');
                Route::post('submissions', 'store')->name('submissions.store');
                Route::get('submissions/{submission}', 'show')->name('submissions.show');
                Route::post('submissions/{submission}/withdraw', 'withdraw')->name('submissions.withdraw');
                Route::post('submissions/{submission}/final', 'uploadFinal')->name('submissions.final');
            });
    });
