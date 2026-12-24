<?php

namespace App\Notifications;

use App\Models\Submission;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Acknowledgement sent to the author, in the language they submitted in. */
class SubmissionReceived extends Notification implements ShouldQueue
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
        $vars = ['conference' => $conference->acronym, 'number' => $submission->number, 'title' => $submission->title];

        $mail = (new MailMessage)
            ->subject(__('submissions.mail.received_subject', $vars))
            ->greeting(__('submissions.mail.greeting', ['name' => $notifiable->name]))
            ->line(__('submissions.mail.received_intro', $vars))
            ->line(__('submissions.mail.received_next'))
            ->action(__('submissions.mail.follow'), url($conference->path().'/submissions/'.$submission->id))
            ->salutation(__('submissions.mail.signature', $vars));

        if ($copyTo = $submission->copyTo()) {
            $mail->cc($copyTo);
        }

        return $mail;
    }
}
