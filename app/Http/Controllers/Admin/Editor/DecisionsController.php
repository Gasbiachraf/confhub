<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\CopyrightStatus;
use App\Enums\RevisionKind;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Submission;
use App\Notifications\ConferenceMail;
use App\Notifications\DecisionMade;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

/** The committee's answers to the author: decision, revision, copyright. */
class DecisionsController extends EditorController
{
    public function store(Request $request, Conference $conference, Submission $submission): RedirectResponse
    {
        $data = $request->validate([
            'decision' => ['required', Rule::in(['accepted', 'rejected', 'minor', 'major'])],
            'message' => ['nullable', 'string', 'max:5000'],
            'due_on' => ['nullable', 'required_if:decision,minor,major', 'date', 'after:today'],
        ], [
            'due_on.required_if' => 'Choisissez la date limite de la révision.',
            'due_on.after' => 'Choisissez une date à venir.',
        ]);

        $revision = RevisionKind::tryFrom($data['decision']);
        $status = $revision ? SubmissionStatus::RevisionRequested : SubmissionStatus::from($data['decision']);

        if (! $submission->status->canMoveTo($status)) {
            throw ValidationException::withMessages(['decision' => $revision && $submission->status === SubmissionStatus::Submitted
                ? 'Faites d’abord évaluer l’article avant de demander une révision.'
                : 'Cet article ne peut plus recevoir cette décision.']);
        }

        DB::transaction(function () use ($submission, $status, $revision, $data) {
            if ($revision) {
                $submission->revisions()->create([
                    'round' => $submission->round,
                    'kind' => $revision,
                    'message' => $data['message'] ?? null,
                    'due_on' => $data['due_on'],
                ]);
                $submission->unsetRelation('revisions');
            } else {
                $submission->decision_message = $data['message'] ?? null;
                $submission->decided_at = now();
            }

            $submission->moveTo($status);
            $submission->user->notify(new DecisionMade($submission));
        });

        return $this->done($conference, $submission, match ($status) {
            SubmissionStatus::Accepted => 'Article accepté. L’auteur a été prévenu par e-mail.',
            SubmissionStatus::Rejected => 'Article refusé. L’auteur a été prévenu par e-mail.',
            default => 'Révision demandée. L’auteur a été prévenu par e-mail.',
        });
    }

    /** More time for a revision, including one that is already late. */
    public function extendRevision(Request $request, Conference $conference, Submission $submission): RedirectResponse
    {
        $data = $request->validate(['due_on' => ['required', 'date', 'after_or_equal:today']]);
        $revision = $submission->openRevision();

        abort_if($revision === null || $submission->status !== SubmissionStatus::RevisionRequested, 404);

        $revision->update([...$data, 'reminders' => 0]);
        $submission->user->notify(ConferenceMail::forAuthor('revision_extended', $submission, $revision->due_on));

        return $this->done($conference, $submission, 'Nouvelle date enregistrée. L’auteur a été prévenu.');
    }

    /** Approve the copyright form, or send it back with a reason. */
    public function copyright(Request $request, Conference $conference, Submission $submission): RedirectResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in([CopyrightStatus::Approved->value, CopyrightStatus::Returned->value])],
            'note' => ['nullable', 'required_if:status,returned', 'string', 'max:1000'],
        ], ['note.required_if' => 'Expliquez ce qui doit être corrigé.']);

        abort_if($submission->status !== SubmissionStatus::Accepted, 404);

        $returned = $data['status'] === CopyrightStatus::Returned->value;

        if ($returned && $submission->copyright_path === null) {
            throw ValidationException::withMessages(['status' => 'L’auteur n’a encore rien envoyé.']);
        }

        // Approving without a file covers forms received another way, such
        // as IEEE's own online form.
        $submission->update(['copyright_status' => $data['status'], 'copyright_note' => $data['note'] ?? null]);

        if ($returned) {
            $submission->user->notify(ConferenceMail::forAuthor('copyright_returned', $submission, message: $data['note']));
        }

        return $this->done($conference, $submission, $returned
            ? 'Formulaire renvoyé à l’auteur.'
            : 'Copyright validé.');
    }

    private function done(Conference $conference, Submission $submission, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('admin.conferences.submissions.show', [$conference, $submission]);
    }
}
