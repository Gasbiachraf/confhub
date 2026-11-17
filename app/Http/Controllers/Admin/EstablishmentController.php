<?php

namespace App\Http\Controllers\Admin;

use App\Enums\EstablishmentRole;
use App\Http\Controllers\Controller;
use App\Models\Establishment;
use App\Rules\AvailableSlug;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

/**
 * Signing up an establishment: whoever creates it becomes its owner.
 */
class EstablishmentController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'slug' => ['required', 'string', 'max:60', new AvailableSlug, Rule::unique('establishments', 'slug')],
            'city' => ['nullable', 'string', 'max:80'],
        ], [
            'slug.unique' => 'Cette adresse est déjà prise par un autre établissement.',
        ]);

        $establishment = DB::transaction(function () use ($data, $request) {
            $establishment = Establishment::create($data);
            $establishment->addMember($request->user(), EstablishmentRole::Owner);

            return $establishment;
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Établissement créé. Créez maintenant votre première conférence.']);

        return to_route('admin.conferences.create', ['establishment' => $establishment->id]);
    }
}
