<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\SessionType;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\ProgrammeSession;
use App\Models\Submission;
use App\Support\SessionBuilder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** Which accepted paper is presented in which session. */
class ScheduleController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        $paper = fn (Submission $submission) => [
            'id' => $submission->id,
            'number' => $submission->number,
            'title' => $submission->title,
            'topic' => $submission->topic?->translate('name'),
            'presentation' => $submission->presentation?->value,
        ];

        return $this->page($conference, 'schedule', [
            'waiting' => SessionBuilder::waiting($conference)->map($paper),
            'sessions' => $conference->sessions()
                ->with('papers.topic')
                ->whereIn('type', [SessionType::Session, SessionType::Workshop])
                ->get()
                ->map(fn (ProgrammeSession $session) => [
                    'id' => $session->id,
                    'day' => $session->day->toDateString(),
                    'startsAt' => substr($session->starts_at, 0, 5),
                    'endsAt' => substr($session->ends_at, 0, 5),
                    'title' => $session->translate('title', $conference->default_locale),
                    'papers' => $session->papers->map($paper),
                ]),
        ]);
    }

    public function build(Request $request, Conference $conference): RedirectResponse
    {
        $plan = $request->validate([
            'day' => [
                'required', 'date_format:Y-m-d',
                'after_or_equal:'.$conference->starts_on->toDateString(),
                'before_or_equal:'.$conference->ends_on->toDateString(),
            ],
            'starts_at' => ['required', 'date_format:H:i'],
            'ends_at' => ['required', 'date_format:H:i', 'after:starts_at'],
            'minutes' => ['required', 'integer', 'between:5,120'],
            'per_session' => ['required', 'integer', 'between:1,20'],
            'pause' => ['required', 'integer', 'between:0,180'],
        ], ['ends_at.after' => 'La fin doit venir après le début.']);

        $result = SessionBuilder::build($conference, $plan);

        Inertia::flash('toast', [
            'type' => $result['left'] > 0 ? 'error' : 'success',
            'message' => $result['left'] > 0
                ? "{$result['papers']} articles placés. Il manque du temps pour {$result['left']} : ajoutez des créneaux ou raccourcissez les présentations."
                : "{$result['sessions']} sessions créées pour {$result['papers']} articles.",
        ]);

        return to_route('admin.conferences.schedule.edit', $conference);
    }

    /** Puts one paper at the end of a session, or takes it out. */
    public function assign(Request $request, Conference $conference, Submission $submission): RedirectResponse
    {
        abort_if($submission->status !== SubmissionStatus::Accepted, 404);

        $data = $request->validate([
            'session_id' => ['nullable', 'integer', Rule::exists('programme_sessions', 'id')->where('conference_id', $conference->id)],
        ]);
        $session = $data['session_id'] ?? null;

        $submission->update([
            'programme_session_id' => $session,
            'session_position' => $session
                ? (int) $conference->submissions()->where('programme_session_id', $session)->max('session_position') + 1
                : 0,
        ]);

        return $this->saved($conference, 'schedule');
    }
}
