<?php

namespace App\Notifications;

use App\Enums\SubmissionStatus;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Acceptance, rejection or request for changes, sent to the author in their language. */
class DecisionMade extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Submission $submission)
    {
        $this->locale($submission->locale);
        $this->afterCommit();
    }

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $submission = $this->submission;
        $conference = $submission->conference;
        $revision = $submission->status === SubmissionStatus::RevisionRequested ? $submission->openRevision() : null;
        $vars = [
            'conference' => $conference->acronym,
            'number' => $submission->number,
            'title' => $submission->title,
            'date' => ConferenceMail::date($conference->final_version_deadline, $submission->locale),
            'due' => $revision ? ConferenceMail::date($revision->due_on, $submission->locale) : null,
        ];
        $kind = match (true) {
            $revision !== null => 'revision',
            $submission->status === SubmissionStatus::Accepted => 'accepted',
            default => 'rejected',
        };
        $intro = $revision ? "revision_{$revision->kind->value}_intro" : "{$kind}_intro";
        // The last word of the committee: on this round, or on the paper.
        $message = $revision ? $revision->message : $submission->decision_message;

        $mail = (new MailMessage)
            ->subject(__("submissions.mail.{$kind}_subject", $vars))
            ->greeting(__('submissions.mail.greeting', ['name' => $notifiable->name]))
            ->line(__("submissions.mail.{$intro}", $vars));

        if ($copyTo = $submission->copyTo()) {
            $mail->cc($copyTo);
        }

        if ($message) {
            $mail->line(__('submissions.mail.message_from_committee'))
                ->line($message);
        }

        return $mail->line(__("submissions.mail.{$kind}_next", $vars))
            ->action(__('submissions.mail.see_reviews'), url($conference->path().'/submissions/'.$submission->id))
            ->salutation(__('submissions.mail.signature', $vars));
    }
}
