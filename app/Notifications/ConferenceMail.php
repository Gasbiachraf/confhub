<?php

namespace App\Notifications;

use App\Models\Conference;
use App\Models\Registration;
use App\Models\Review;
use App\Models\Submission;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * The short emails around a conference: reminders, registrations,
 * certificates. The texts live in lang/{locale}/mails.php under $key.
 */
class ConferenceMail extends Notification implements ShouldQueue
{
    use Queueable;

    /** @param array<string, string|int> $vars */
    public function __construct(
        public Conference $conference,
        public string $key,
        public array $vars,
        public string $url,
        string $language = 'fr',
        public ?string $message = null,
        public ?string $copyTo = null,
    ) {
        $this->locale($language);
        $this->afterCommit();
    }

    /** About a paper, to its author. */
    public static function forAuthor(string $key, Submission $submission, ?CarbonInterface $date = null, ?string $message = null): self
    {
        return new self(
            $submission->conference,
            $key,
            [
                'number' => $submission->number,
                'title' => $submission->title,
                'date' => $date ? self::date($date, $submission->locale) : '',
            ],
            url($submission->conference->path().'/submissions/'.$submission->id),
            $submission->locale,
            $message,
            $submission->copyTo(),
        );
    }

    /** About an assigned paper, to its reviewer. Never names the authors. */
    public static function forReviewer(string $key, Review $review): self
    {
        $submission = $review->submission;

        return new self($submission->conference, $key, [
            'number' => $submission->number,
            'title' => $submission->title,
            'date' => self::date($review->due_on, 'fr'),
        ], route('reviews.show', $review));
    }

    public static function forParticipant(string $key, Registration $registration, ?string $message = null): self
    {
        return new self($registration->conference, $key, [
            'number' => $registration->number,
            'amount' => number_format($registration->total_amount, 0, ',', ' ').' '.$registration->currency,
        ], url($registration->conference->path().'/register'), $registration->locale, $message);
    }

    public static function date(CarbonInterface $date, string $locale): string
    {
        return $date->locale($locale)->isoFormat('LL');
    }

    /** @return list<string> */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $vars = ['conference' => $this->conference->acronym, ...$this->vars];
        $text = "mails.{$this->key}";

        $mail = (new MailMessage)
            ->subject(__("{$text}.subject", $vars))
            ->greeting($notifiable instanceof User ? __('mails.greeting', ['name' => $notifiable->name]) : __('mails.hello'));

        foreach (array_keys((array) __("{$text}.lines")) as $index) {
            $mail->line(__("{$text}.lines.{$index}", $vars));
        }

        if ($this->message) {
            $label = "{$text}.message";
            $mail->line(trans()->has($label) ? __($label) : __('mails.message'))->line($this->message);
        }

        if ($this->copyTo) {
            $mail->cc($this->copyTo);
        }

        return $mail->action(__("{$text}.action"), $this->url)->salutation(__('mails.signature', $vars));
    }
}
