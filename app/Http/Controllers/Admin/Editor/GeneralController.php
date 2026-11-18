<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Models\Conference;
use App\Rules\AvailableSlug;
use App\Support\Admin\EditorData;
use App\Support\Admin\TranslatableRules;
use App\Support\ConferencePresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Response;

class GeneralController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        return $this->page($conference, 'general', [
            'general' => [
                'acronym' => $conference->acronym,
                'slug' => $conference->slug,
                'locales' => $conference->locales,
                'default_locale' => $conference->default_locale,
                'accent_color' => $conference->accent_color,
                'contact_email' => $conference->contact_email,
                'name' => EditorData::translations($conference, 'name'),
                'tagline' => EditorData::translations($conference, 'tagline'),
                'description' => EditorData::translations($conference, 'description'),
                'venue' => EditorData::translations($conference, 'venue'),
            ],
            'establishmentSlug' => $conference->establishment->slug,
            'cover' => ConferencePresenter::imageUrl($conference->cover_image_path),
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $locales = config('tenancy.locales');
        $chosen = array_values(array_intersect($locales, (array) $request->input('locales', [])));
        $default = in_array($request->input('default_locale'), $chosen, true)
            ? $request->input('default_locale')
            : null;

        $data = $request->validate([
            'acronym' => ['required', 'string', 'max:40'],
            'slug' => [
                'required', 'string', 'max:60', new AvailableSlug,
                Rule::unique('conferences', 'slug')
                    ->where('establishment_id', $conference->establishment_id)
                    ->ignore($conference),
            ],
            'locales' => ['required', 'array', 'min:1'],
            'locales.*' => ['string', Rule::in($locales), 'distinct'],
            'default_locale' => ['required', Rule::in($chosen)],
            'accent_color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'contact_email' => ['nullable', 'email', 'max:160'],
            ...TranslatableRules::make('name', $default, 200),
            ...TranslatableRules::make('tagline', null, 240),
            ...TranslatableRules::make('description', null, 5000),
            ...TranslatableRules::make('venue', null, 200),
        ], [
            'slug.unique' => 'Une autre conférence de votre établissement utilise déjà cette adresse.',
            'default_locale.in' => 'La langue principale doit faire partie des langues proposées.',
            'accent_color.regex' => 'Choisissez une couleur au format #RRGGBB.',
        ]);

        $conference->update([...$data, 'locales' => $chosen]);

        return $this->saved($conference, 'general');
    }
}
