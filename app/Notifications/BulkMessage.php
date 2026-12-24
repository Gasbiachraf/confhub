<?php

namespace App\Notifications;

use App\Models\Conference;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** One recipient's copy of a message organisers wrote themselves. */
class BulkMessage extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Conference $conference,
        public string $subject,
        public string $body,
        public ?string $copyTo = null,
    ) {
        $this->afterCommit();
    }

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        // Its own view: the text is shown as typed, without the greeting and
        // signature Laravel adds, and without reading it as Markdown.
        $mail = (new MailMessage)
            ->subject($this->subject)
            ->view(['mail.bulk', 'mail.bulk-text'], ['body' => $this->body, 'conference' => $this->conference]);

        if ($this->copyTo) {
            $mail->cc($this->copyTo);
        }

        return $this->conference->contact_email ? $mail->replyTo($this->conference->contact_email) : $mail;
    }
}
