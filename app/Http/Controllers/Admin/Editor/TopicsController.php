<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Models\Conference;
use App\Models\Topic;
use App\Support\Admin\EditorData;
use App\Support\Admin\ListSync;
use App\Support\Admin\TranslatableRules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Response;

class TopicsController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        return $this->page($conference, 'topics', [
            'topics' => $conference->topics->map(fn (Topic $topic) => [
                'id' => $topic->id,
                'name' => EditorData::translations($topic, 'name'),
                'description' => EditorData::translations($topic, 'description'),
            ]),
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $data = $request->validate([
            'topics' => ['present', 'array', 'max:50'],
            'topics.*.id' => ['nullable', 'integer'],
            ...TranslatableRules::make('topics.*.name', $conference->default_locale, 160),
            ...TranslatableRules::make('topics.*.description', null, 500),
        ]);

        DB::transaction(fn () => ListSync::sync($conference->topics(), $data['topics'], fn (array $topic, int $position) => [
            'name' => $topic['name'],
            'description' => $topic['description'] ?? null,
            'position' => $position,
        ]));

        return $this->saved($conference, 'topics');
    }
}
