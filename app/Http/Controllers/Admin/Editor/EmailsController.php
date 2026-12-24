<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\MailAudience;
use App\Models\BulkEmail;
use App\Models\Conference;
use App\Models\EmailTemplate;
use App\Notifications\BulkMessage;
use App\Support\BulkMailer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/** Writing to a whole group, with saved templates and a record of what was sent. */
class EmailsController extends EditorController
{
    public function edit(Request $request, Conference $conference): Response
    {
        return $this->page($conference, 'emails', [
            'audiences' => collect(MailAudience::cases())->map(fn (MailAudience $audience) => [
                'value' => $audience->value,
                'label' => $audience->label(),
                'count' => BulkMailer::recipients($conference, $audience)->count(),
                'variables' => BulkMailer::variables($audience),
            ]),
            'templates' => $conference->emailTemplates->map->only(['id', 'name', 'subject', 'body']),
            'starters' => BulkMailer::starters(),
            'preview' => $request->session()->get('email_preview'),
            'history' => $conference->bulkEmails()->with('user')->limit(50)->get()->map(fn (BulkEmail $email) => [
                'id' => $email->id,
                'subject' => $email->subject,
                'body' => $email->body,
                'audience' => $email->audience->label(),
                'recipients' => $email->recipients,
                'sender' => $email->user?->name,
                'sentAt' => $email->created_at?->toIso8601String(),
            ]),
        ]);
    }

    /** Shows the message as its first recipient will read it. Nothing is sent. */
    public function preview(Request $request, Conference $conference): RedirectResponse
    {
        [$data, $audience] = $this->message($request);
        $first = BulkMailer::recipients($conference, $audience)->first();

        if (! $first) {
            throw ValidationException::withMessages(['audience' => 'Personne ne correspond à ce choix pour le moment.']);
        }

        return to_route('admin.conferences.emails.edit', $conference)->with('email_preview', [
            'to' => $first['user']->name.' <'.$first['user']->email.'>',
            'subject' => BulkMailer::render($data['subject'], $first['vars']),
            'body' => BulkMailer::render($data['body'], $first['vars']),
        ]);
    }

    public function send(Request $request, Conference $conference): RedirectResponse
    {
        [$data, $audience] = $this->message($request);
        $recipients = BulkMailer::recipients($conference, $audience);

        if ($recipients->isEmpty()) {
            throw ValidationException::withMessages(['audience' => 'Personne ne correspond à ce choix pour le moment.']);
        }

        DB::transaction(function () use ($conference, $request, $data, $recipients) {
            $conference->bulkEmails()->create([...$data, 'user_id' => $request->user()->id, 'recipients' => $recipients->count()]);

            foreach ($recipients as $recipient) {
                $recipient['user']->notify(new BulkMessage(
                    $conference,
                    BulkMailer::render($data['subject'], $recipient['vars']),
                    BulkMailer::render($data['body'], $recipient['vars']),
                    $recipient['copyTo'],
                ));
            }
        });

        return $this->done($conference, trans_choice('{1} E-mail envoyé à une personne.|[2,*] :count e-mails envoyés.', $recipients->count()));
    }

    public function storeTemplate(Request $request, Conference $conference): RedirectResponse
    {
        $conference->emailTemplates()->create($this->templateData($request));

        return $this->done($conference, 'Modèle enregistré.');
    }

    public function updateTemplate(Request $request, Conference $conference, EmailTemplate $emailTemplate): RedirectResponse
    {
        $emailTemplate->update($this->templateData($request));

        return $this->done($conference, 'Modèle mis à jour.');
    }

    public function destroyTemplate(Conference $conference, EmailTemplate $emailTemplate): RedirectResponse
    {
        $emailTemplate->delete();

        return $this->done($conference, 'Modèle supprimé.');
    }

    /** @return array<string, string> */
    private function templateData(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'subject' => ['required', 'string', 'max:200'],
            'body' => ['required', 'string', 'max:10000'],
        ]);
    }

    /** @return array{0: array{audience: string, subject: string, body: string}, 1: MailAudience} */
    private function message(Request $request): array
    {
        $data = $request->validate([
            'audience' => ['required', Rule::enum(MailAudience::class)],
            'subject' => ['required', 'string', 'max:200'],
            'body' => ['required', 'string', 'max:10000'],
        ]);
        $audience = MailAudience::from($data['audience']);

        // A typo such as {tite} must not reach three hundred people.
        foreach (['subject', 'body'] as $field) {
            if ($unknown = BulkMailer::unknown($data[$field], $audience)) {
                throw ValidationException::withMessages([
                    $field => 'Variable inconnue pour ces destinataires : {'.implode('}, {', $unknown).'}.',
                ]);
            }
        }

        return [$data, $audience];
    }

    private function done(Conference $conference, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('admin.conferences.emails.edit', $conference);
    }
}
