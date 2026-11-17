<?php

namespace App\Http\Controllers;

use App\Models\Conference;
use App\Models\Establishment;
use App\Support\Admin\PublicationChecklist;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * "My conferences": every conference of every establishment the user
 * belongs to. A user without an establishment is invited to create one.
 */
class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $establishments = $request->user()->establishments()
            ->with(['conferences' => fn ($query) => $query->orderByDesc('starts_on')])
            ->orderBy('name')
            ->get();

        return Inertia::render('dashboard', [
            'establishments' => $establishments->map(fn (Establishment $establishment) => [
                'id' => $establishment->id,
                'name' => $establishment->name,
                'city' => $establishment->city,
                'conferences' => $establishment->conferences->map(function (Conference $conference) use ($establishment) {
                    $conference->setRelation('establishment', $establishment);
                    $checklist = PublicationChecklist::for($conference);

                    return [
                        'id' => $conference->id,
                        'acronym' => $conference->acronym,
                        'name' => $conference->translate('name', $conference->default_locale),
                        'published' => $conference->isPublished(),
                        'path' => $conference->path(),
                        'startsOn' => $conference->starts_on->toDateString(),
                        'endsOn' => $conference->ends_on->toDateString(),
                        'updatedAt' => $conference->updated_at?->toIso8601String(),
                        'missing' => collect($checklist)->where('required', true)->where('done', false)->count(),
                    ];
                }),
            ]),
        ]);
    }
}
