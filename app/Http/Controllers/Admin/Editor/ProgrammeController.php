<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\SessionType;
use App\Models\Conference;
use App\Models\ProgrammeSession;
use App\Models\SpecialSession;
use App\Support\Admin\EditorData;
use App\Support\Admin\ListSync;
use App\Support\Admin\TranslatableRules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Response;

/** The timetable, and the special sessions that can be placed in it. */
class ProgrammeController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        return $this->page($conference, 'programme', [
            'specialSessions' => $conference->specialSessions->map(fn (SpecialSession $session) => [
                ...$session->only(['id', 'chair', 'chair_affiliation', 'contact_email']),
                'title' => EditorData::translations($session, 'title'),
                'description' => EditorData::translations($session, 'description'),
            ]),
            'sessions' => $conference->sessions->map(fn (ProgrammeSession $session) => [
                'id' => $session->id,
                'day' => $session->day->toDateString(),
                'starts_at' => substr($session->starts_at, 0, 5),
                'ends_at' => substr($session->ends_at, 0, 5),
                'type' => $session->type->value,
                'special_session_id' => $session->special_session_id,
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
            'special_sessions' => ['present', 'array', 'max:40'],
            'special_sessions.*.id' => ['nullable', 'integer'],
            'special_sessions.*.chair' => ['nullable', 'string', 'max:200'],
            'special_sessions.*.chair_affiliation' => ['nullable', 'string', 'max:200'],
            'special_sessions.*.contact_email' => ['nullable', 'email', 'max:160'],
            ...TranslatableRules::make('special_sessions.*.title', $conference->default_locale, 250),
            ...TranslatableRules::make('special_sessions.*.description', null, 2000),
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
            'sessions.*.special_session_id' => ['nullable', 'integer'],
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

        DB::transaction(function () use ($conference, $data) {
            ListSync::sync($conference->specialSessions(), $data['special_sessions'], fn (array $session, int $position) => [
                'title' => $session['title'],
                'description' => $session['description'] ?? null,
                'chair' => $session['chair'] ?? null,
                'chair_affiliation' => $session['chair_affiliation'] ?? null,
                'contact_email' => $session['contact_email'] ?? null,
                'position' => $position,
            ]);

            // Read after the save: a special session that was just removed, or
            // that belongs to another conference, cannot be linked to.
            $linkable = $conference->specialSessions()->pluck('id')->all();

            ListSync::sync($conference->sessions(), $data['sessions'], function (array $session) use ($linkable) {
                $special = $session['special_session_id'] ?? null;
                $hostsOne = in_array($session['type'], [SessionType::Session->value, SessionType::Workshop->value], true);

                return [
                    'day' => $session['day'],
                    'starts_at' => $session['starts_at'],
                    'ends_at' => $session['ends_at'],
                    'type' => $session['type'],
                    'special_session_id' => $hostsOne && in_array((int) $special, $linkable, true) ? (int) $special : null,
                    'title' => $session['title'],
                    'speaker' => $session['speaker'] ?? null,
                    'location' => $session['location'] ?? null,
                    'description' => $session['description'] ?? null,
                ];
            });
        });

        return $this->saved($conference, 'programme');
    }
}
