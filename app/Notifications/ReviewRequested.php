<?php

namespace App\Notifications;

use App\Models\Review;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Tells a reviewer a paper was assigned to them. It names the paper, never
 * its authors, so it is safe in double blind too.
 */
class ReviewRequested extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Review $review)
    {
        // The reviewer space is in French, like the rest of the back office.
        $this->locale('fr');
        $this->afterCommit();
    }

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(User $notifiable): MailMessage
    {
        $submission = $this->review->submission;
        $conference = $submission->conference;
        $vars = [
            'conference' => $conference->acronym,
            'number' => $submission->number,
            'title' => $submission->title,
            'date' => $this->review->due_on->locale('fr')->isoFormat('LL'),
        ];

        return (new MailMessage)
            ->subject(__('submissions.mail.review_subject', $vars))
            ->greeting(__('submissions.mail.greeting', ['name' => $notifiable->name]))
            ->line(__('submissions.mail.review_intro', $vars))
            ->line(__('submissions.mail.review_due', $vars))
            ->action(__('submissions.mail.review_action'), route('reviews.show', $this->review))
            ->salutation(__('submissions.mail.signature', $vars));
    }
}
