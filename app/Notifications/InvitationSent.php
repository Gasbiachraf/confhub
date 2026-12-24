<?php

namespace App\Notifications;

use App\Enums\ConferenceRole;
use App\Models\ConferenceInvitation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * Sent to an email address, which may not have an account yet. The link
 * carries the plain token; only its hash is stored.
 */
class InvitationSent extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public ConferenceInvitation $invitation, public string $token)
    {
        $this->locale('fr');
        $this->afterCommit();
    }

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $conference = $this->invitation->conference;
        $role = $this->invitation->role === ConferenceRole::Organiser ? 'organiser' : 'invitation';
        $vars = [
            'conference' => $conference->acronym,
            'name' => $conference->translate('name', $conference->default_locale),
            'establishment' => $conference->establishment->name,
            'email' => $this->invitation->email,
        ];

        return (new MailMessage)
            ->subject(__("submissions.mail.{$role}_subject", $vars))
            ->line(__("submissions.mail.{$role}_intro", $vars))
            ->line(__('submissions.mail.invitation_account', $vars))
            ->action(__('submissions.mail.invitation_action'), route('invitations.show', $this->token))
            ->salutation(__('submissions.mail.signature', $vars));
    }
}
