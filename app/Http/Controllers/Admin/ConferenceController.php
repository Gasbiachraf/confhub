<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ConferenceStatus;
use App\Http\Controllers\Controller;
use App\Models\Establishment;
use App\Rules\AvailableSlug;
use App\Support\Admin\DateRules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Creating a conference asks only for what the site cannot exist without.
 * Everything else is filled in afterwards, section by section, as a draft.
 */
class ConferenceController extends Controller
{
    public function create(Request $request): Response|RedirectResponse
    {
        $establishments = $request->user()->establishments()->orderBy('name')->get(['establishments.id', 'name', 'slug']);

        if ($establishments->isEmpty()) {
            return to_route('dashboard');
        }

        return Inertia::render('admin/conferences/create', [
            'establishments' => $establishments->map(fn (Establishment $establishment) => [
                'id' => $establishment->id,
                'name' => $establishment->name,
                'slug' => $establishment->slug,
            ]),
            'selected' => (int) $request->query('establishment', $establishments->first()->id),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'establishment_id' => [
                'required', 'integer',
                // Only an establishment the user belongs to.
                Rule::exists('establishment_user', 'establishment_id')->where('user_id', $request->user()->id),
            ],
            'acronym' => ['required', 'string', 'max:40'],
            'name' => ['required', 'string', 'max:200'],
            'slug' => [
                'required', 'string', 'max:60', new AvailableSlug,
                Rule::unique('conferences', 'slug')->where('establishment_id', $request->integer('establishment_id')),
            ],
            ...DateRules::rules(),
        ], [
            ...DateRules::messages(),
            'establishment_id.exists' => 'Choisissez un de vos établissements.',
            'slug.unique' => 'Une autre conférence de votre établissement utilise déjà cette adresse.',
        ]);

        $establishment = Establishment::findOrFail($request->integer('establishment_id'));

        $conference = $establishment->conferences()->create([
            ...$data,
            'name' => ['fr' => $data['name']],
            'status' => ConferenceStatus::Draft,
            'default_locale' => 'fr',
            'locales' => ['fr', 'en'],
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Conférence créée en brouillon. Complétez les sections, puis publiez-la.']);

        return to_route('admin.conferences.general.edit', $conference);
    }
}
