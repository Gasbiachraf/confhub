<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\PartnerKind;
use App\Models\Conference;
use App\Models\Partner;
use App\Models\Speaker;
use App\Models\SpecialSession;
use App\Support\Admin\EditorData;
use App\Support\Admin\ListSync;
use App\Support\Admin\TranslatableRules;
use App\Support\ConferencePresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Response;

/** Keynote speakers, special sessions and partners, saved together. */
class HighlightsController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        return $this->page($conference, 'highlights', [
            'highlights' => [
                'speakers' => $conference->speakers->map(fn (Speaker $speaker) => [
                    ...$speaker->only(['id', 'name', 'affiliation', 'country']),
                    'talk_title' => EditorData::translations($speaker, 'talk_title'),
                    'bio' => EditorData::translations($speaker, 'bio'),
                    'image' => ConferencePresenter::imageUrl($speaker->image_path),
                ]),
                'special_sessions' => $conference->specialSessions->map(fn (SpecialSession $session) => [
                    ...$session->only(['id', 'chair', 'chair_affiliation', 'contact_email']),
                    'title' => EditorData::translations($session, 'title'),
                    'description' => EditorData::translations($session, 'description'),
                ]),
                'partners' => $conference->partners->map(fn (Partner $partner) => [
                    ...$partner->only(['id', 'name', 'website']),
                    'kind' => $partner->kind->value,
                    'image' => ConferencePresenter::imageUrl($partner->image_path),
                ]),
            ],
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $data = $request->validate([
            'speakers' => ['present', 'array', 'max:40'],
            'speakers.*.id' => ['nullable', 'integer'],
            'speakers.*.name' => ['required', 'string', 'max:160'],
            'speakers.*.affiliation' => ['nullable', 'string', 'max:200'],
            'speakers.*.country' => ['nullable', 'string', 'max:80'],
            ...TranslatableRules::make('speakers.*.talk_title', null, 250),
            ...TranslatableRules::make('speakers.*.bio', null, 2000),
            'special_sessions' => ['present', 'array', 'max:40'],
            'special_sessions.*.id' => ['nullable', 'integer'],
            'special_sessions.*.chair' => ['nullable', 'string', 'max:200'],
            'special_sessions.*.chair_affiliation' => ['nullable', 'string', 'max:200'],
            'special_sessions.*.contact_email' => ['nullable', 'email', 'max:160'],
            ...TranslatableRules::make('special_sessions.*.title', $conference->default_locale, 250),
            ...TranslatableRules::make('special_sessions.*.description', null, 2000),
            'partners' => ['present', 'array', 'max:60'],
            'partners.*.id' => ['nullable', 'integer'],
            'partners.*.name' => ['required', 'string', 'max:160'],
            'partners.*.kind' => ['required', Rule::enum(PartnerKind::class)],
            'partners.*.website' => ['nullable', 'url:http,https', 'max:250'],
        ], [
            'partners.*.website.url' => 'Saisissez une adresse complète, avec https://.',
        ]);

        DB::transaction(function () use ($conference, $data) {
            ListSync::sync($conference->speakers(), $data['speakers'], fn (array $speaker, int $position) => [
                'name' => $speaker['name'],
                'affiliation' => $speaker['affiliation'] ?? null,
                'country' => $speaker['country'] ?? null,
                'talk_title' => $speaker['talk_title'] ?? null,
                'bio' => $speaker['bio'] ?? null,
                'position' => $position,
            ]);
            ListSync::sync($conference->specialSessions(), $data['special_sessions'], fn (array $session, int $position) => [
                'title' => $session['title'],
                'description' => $session['description'] ?? null,
                'chair' => $session['chair'] ?? null,
                'chair_affiliation' => $session['chair_affiliation'] ?? null,
                'contact_email' => $session['contact_email'] ?? null,
                'position' => $position,
            ]);
            ListSync::sync($conference->partners(), $data['partners'], fn (array $partner, int $position) => [
                'name' => $partner['name'],
                'kind' => $partner['kind'],
                'website' => $partner['website'] ?? null,
                'position' => $position,
            ]);
        });

        return $this->saved($conference, 'highlights');
    }
}
