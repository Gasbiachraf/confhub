<?php

namespace App\Support;

use App\Enums\MailAudience;
use App\Enums\RegistrationStatus;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Registration;
use App\Models\Submission;
use App\Models\User;
use App\Notifications\ConferenceMail;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Who a bulk email goes to and what each {variable} becomes for them.
 * Author audiences get one email per paper, because the paper's title and
 * link are part of the message.
 */
class BulkMailer
{
    /** Available in every message. */
    public const COMMON = ['nom', 'conference', 'site'];

    /** Only for author audiences. */
    public const PAPER = ['numero', 'titre', 'lien', 'date_finale'];

    /** @return list<string> */
    public static function variables(MailAudience $audience): array
    {
        return self::aboutPapers($audience) ? [...self::COMMON, ...self::PAPER] : self::COMMON;
    }

    private static function aboutPapers(MailAudience $audience): bool
    {
        return in_array($audience, [
            MailAudience::AllAuthors, MailAudience::AcceptedAuthors, MailAudience::MissingFinal,
            MailAudience::Unregistered, MailAudience::RevisionAuthors, MailAudience::RejectedAuthors,
        ], true);
    }

    /** @return Collection<int, array{user: User, copyTo: string|null, vars: array<string, string>}> */
    public static function recipients(Conference $conference, MailAudience $audience): Collection
    {
        $common = ['conference' => $conference->acronym, 'site' => url($conference->path())];

        if (self::aboutPapers($audience)) {
            return self::papers($conference, $audience)->map(fn (Submission $submission) => self::recipient($submission->user, $submission->copyTo(), [
                ...$common,
                'numero' => (string) $submission->number,
                'titre' => $submission->title,
                'lien' => url($conference->path().'/submissions/'.$submission->id),
                'date_finale' => ConferenceMail::date($conference->final_version_deadline, $submission->locale),
            ]));
        }

        return self::people($conference, $audience)->values()->map(fn (User $user) => self::recipient($user, null, $common));
    }

    /**
     * @param  array<string, string>  $vars
     * @return array{user: User, copyTo: string|null, vars: array<string, string>}
     */
    private static function recipient(User $user, ?string $copyTo, array $vars): array
    {
        return ['user' => $user, 'copyTo' => $copyTo, 'vars' => [...$vars, 'nom' => $user->name]];
    }

    /** @return Collection<int, Submission> */
    private static function papers(Conference $conference, MailAudience $audience): Collection
    {
        $active = [RegistrationStatus::Pending, RegistrationStatus::Confirmed];

        $query = $conference->submissions()->with('user')->orderBy('number');

        return (match ($audience) {
            MailAudience::AcceptedAuthors => $query->where('status', SubmissionStatus::Accepted),
            MailAudience::MissingFinal => $query->where('status', SubmissionStatus::Accepted)->whereNull('final_file_path'),
            MailAudience::Unregistered => $query->where('status', SubmissionStatus::Accepted)
                ->whereDoesntHave('registrations', fn (Builder $registrations) => $registrations->whereIn('status', $active)),
            MailAudience::RevisionAuthors => $query->where('status', SubmissionStatus::RevisionRequested),
            MailAudience::RejectedAuthors => $query->where('status', SubmissionStatus::Rejected),
            default => $query->whereNot('status', SubmissionStatus::Withdrawn),
        })->get()->toBase();
    }

    /** @return Collection<int, User> */
    private static function people(Conference $conference, MailAudience $audience): Collection
    {
        $registered = fn (RegistrationStatus $status) => $conference->registrations()
            ->with('user')
            ->where('status', $status)
            ->get()
            ->map(fn (Registration $registration) => $registration->user)
            ->unique('id');

        return (match ($audience) {
            MailAudience::PendingReviewers => $conference->reviewers()
                ->whereHas('reviews', fn (Builder $query) => $query
                    ->whereNull('submitted_at')
                    ->whereNull('declined_at')
                    ->whereRelation('submission', 'conference_id', $conference->id)
                    ->whereRelation('submission', 'status', SubmissionStatus::UnderReview))
                ->orderBy('name')->get(),
            MailAudience::Registered => $registered(RegistrationStatus::Confirmed),
            MailAudience::PendingRegistrations => $registered(RegistrationStatus::Pending),
            default => $conference->reviewers()->orderBy('name')->get(),
        })->toBase();
    }

    /** @return list<string> Variables in the text that this audience does not have. */
    public static function unknown(string $text, MailAudience $audience): array
    {
        preg_match_all('/\{([a-z_]+)\}/', $text, $found);

        return array_values(array_unique(array_diff($found[1], self::variables($audience))));
    }

    /** @param array<string, string> $vars */
    public static function render(string $text, array $vars): string
    {
        return strtr($text, collect($vars)->mapWithKeys(fn (string $value, string $key) => ['{'.$key.'}' => $value])->all());
    }

    /**
     * Texts to start from, which organisers can adapt and save as their own.
     *
     * @return list<array{name: string, audience: string, subject: string, body: string}>
     */
    public static function starters(): array
    {
        return [
            [
                'name' => 'Rappel : version finale',
                'audience' => MailAudience::MissingFinal->value,
                'subject' => '[{conference}] Version finale de l’article n° {numero}',
                'body' => "Bonjour {nom},\n\nVotre article « {titre} » est accepté, mais sa version finale manque encore.\n\nDéposez-la avant le {date_finale} depuis votre espace :\n{lien}\n\nMerci,\nLe comité d’organisation",
            ],
            [
                'name' => 'Rappel : inscription',
                'audience' => MailAudience::Unregistered->value,
                'subject' => '[{conference}] Inscription pour l’article n° {numero}',
                'body' => "Bonjour {nom},\n\nPour que l’article « {titre} » figure au programme, l’un de ses auteurs doit s’inscrire :\n{site}/register\n\nMerci,\nLe comité d’organisation",
            ],
            [
                'name' => 'Programme disponible',
                'audience' => MailAudience::AcceptedAuthors->value,
                'subject' => '[{conference}] Le programme est en ligne',
                'body' => "Bonjour {nom},\n\nLe programme de {conference} est en ligne. Vérifiez l’horaire de votre présentation :\n{site}/programme\n\nÀ bientôt,\nLe comité d’organisation",
            ],
            [
                'name' => 'Remerciements au comité',
                'audience' => MailAudience::Reviewers->value,
                'subject' => '[{conference}] Merci pour vos évaluations',
                'body' => "Bonjour {nom},\n\nMerci pour le temps consacré à l’évaluation des articles de {conference}.\n\nCordialement,\nLe comité d’organisation",
            ],
        ];
    }
}
