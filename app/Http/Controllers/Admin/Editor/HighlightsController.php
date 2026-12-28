<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\PartnerKind;
use App\Models\Conference;
use App\Models\Partner;
use App\Models\Speaker;
use App\Support\Admin\EditorData;
use App\Support\Admin\ListSync;
use App\Support\Admin\TranslatableRules;
use App\Support\ConferencePresenter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Response;

/** Keynote speakers and partners, saved together. */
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
