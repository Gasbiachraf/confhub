<?php

use App\Http\Controllers\Admin\ConferenceController;
use App\Http\Controllers\Admin\Editor\CityController;
use App\Http\Controllers\Admin\Editor\CommitteesController;
use App\Http\Controllers\Admin\Editor\DatesController;
use App\Http\Controllers\Admin\Editor\FeesController;
use App\Http\Controllers\Admin\Editor\GeneralController;
use App\Http\Controllers\Admin\Editor\ProgrammeController;
use App\Http\Controllers\Admin\Editor\PublicationController;
use App\Http\Controllers\Admin\Editor\TopicsController;
use App\Http\Controllers\Admin\EstablishmentController;
use App\Http\Middleware\UseLocale;
use App\Models\Conference;
use Illuminate\Support\Facades\Route;

/*
| Establishment back office. Conferences are addressed by id here; the
| "update" policy answers 404 to anyone outside the owning establishment.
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
            ];

            foreach ($sections as $section => $controller) {
                Route::get($section, [$controller, 'edit'])->name("{$section}.edit");
                Route::put($section, [$controller, 'update'])->name("{$section}.update");
            }

            Route::get('publication', [PublicationController::class, 'edit'])->name('publication.edit');
            Route::post('publication', [PublicationController::class, 'store'])->name('publication.store');
            Route::delete('publication', [PublicationController::class, 'destroy'])->name('publication.destroy');
        });
});
