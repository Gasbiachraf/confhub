<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\SessionType;
use App\Models\Conference;
use App\Models\ProgrammeSession;
use App\Support\Admin\EditorData;
use App\Support\Admin\ListSync;
use App\Support\Admin\TranslatableRules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Response;

class ProgrammeController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        return $this->page($conference, 'programme', [
            'sessions' => $conference->sessions->map(fn (ProgrammeSession $session) => [
                'id' => $session->id,
                'day' => $session->day->toDateString(),
                'starts_at' => substr($session->starts_at, 0, 5),
                'ends_at' => substr($session->ends_at, 0, 5),
                'type' => $session->type->value,
                'title' => EditorData::translations($session, 'title'),
                'speaker' => $session->speaker,
                'location' => EditorData::translations($session, 'location'),
                'description' => EditorData::translations($session, 'description'),
            ]),
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $validator = Validator::make($request->all(), [
            'sessions' => ['present', 'array', 'max:300'],
            'sessions.*.id' => ['nullable', 'integer'],
            'sessions.*.day' => [
                'required', 'date_format:Y-m-d',
                'after_or_equal:'.$conference->starts_on->toDateString(),
                'before_or_equal:'.$conference->ends_on->toDateString(),
            ],
            'sessions.*.starts_at' => ['required', 'date_format:H:i'],
            'sessions.*.ends_at' => ['required', 'date_format:H:i'],
            'sessions.*.type' => ['required', Rule::enum(SessionType::class)],
            'sessions.*.speaker' => ['nullable', 'string', 'max:120'],
            ...TranslatableRules::make('sessions.*.title', $conference->default_locale, 200),
            ...TranslatableRules::make('sessions.*.location', null, 120),
            ...TranslatableRules::make('sessions.*.description', null, 1000),
        ], [
            'sessions.*.day.after_or_equal' => 'Ce jour est en dehors des dates de la conférence.',
            'sessions.*.day.before_or_equal' => 'Ce jour est en dehors des dates de la conférence.',
        ]);

        $validator->after(function ($validator) use ($request) {
            foreach ((array) $request->input('sessions', []) as $index => $session) {
                $start = $session['starts_at'] ?? null;
                $end = $session['ends_at'] ?? null;

                if (is_string($start) && is_string($end) && $end <= $start
                    && ! $validator->errors()->has("sessions.{$index}.ends_at")) {
                    $validator->errors()->add("sessions.{$index}.ends_at", 'La fin doit venir après le début.');
                }
            }
        });

        $data = $validator->validate();

        DB::transaction(fn () => ListSync::sync($conference->sessions(), $data['sessions'], fn (array $session) => [
            'day' => $session['day'],
            'starts_at' => $session['starts_at'],
            'ends_at' => $session['ends_at'],
            'type' => $session['type'],
            'title' => $session['title'],
            'speaker' => $session['speaker'] ?? null,
            'location' => $session['location'] ?? null,
            'description' => $session['description'] ?? null,
        ]));

        return $this->saved($conference, 'programme');
    }
}
