<?php

use App\Http\Controllers\ConferenceSiteController;
use App\Http\Controllers\DashboardController;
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

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)
        ->middleware(UseLocale::class.':fr')
        ->name('dashboard');
});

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
    });
