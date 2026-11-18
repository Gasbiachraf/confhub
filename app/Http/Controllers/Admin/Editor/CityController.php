<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Models\Conference;
use App\Models\Monument;
use App\Support\Admin\EditorData;
use App\Support\Admin\ListSync;
use App\Support\Admin\TranslatableRules;
use App\Support\ConferencePresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Response;

class CityController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        return $this->page($conference, 'city', [
            'city' => [
                'city_name' => EditorData::translations($conference, 'city_name'),
                'city_description' => EditorData::translations($conference, 'city_description'),
                'monuments' => $conference->monuments->map(fn (Monument $monument) => [
                    'id' => $monument->id,
                    'name' => EditorData::translations($monument, 'name'),
                    'description' => EditorData::translations($monument, 'description'),
                    'image' => ConferencePresenter::imageUrl($monument->image_path),
                ]),
            ],
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $data = $request->validate([
            ...TranslatableRules::make('city_name', null, 80),
            ...TranslatableRules::make('city_description', null, 5000),
            'monuments' => ['present', 'array', 'max:30'],
            'monuments.*.id' => ['nullable', 'integer'],
            ...TranslatableRules::make('monuments.*.name', $conference->default_locale, 120),
            ...TranslatableRules::make('monuments.*.description', null, 800),
        ]);

        DB::transaction(function () use ($conference, $data) {
            $conference->update([
                'city_name' => $data['city_name'] ?? null,
                'city_description' => $data['city_description'] ?? null,
            ]);

            ListSync::sync($conference->monuments(), $data['monuments'], fn (array $monument, int $position) => [
                'name' => $monument['name'],
                'description' => $monument['description'] ?? null,
                'position' => $position,
            ]);
        });

        return $this->saved($conference, 'city');
    }
}
