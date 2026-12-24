<?php

namespace App\Support;

use App\Enums\CertificateType;
use App\Enums\RegistrationStatus;
use App\Enums\SubmissionStatus;
use App\Models\Certificate;
use App\Models\Conference;
use App\Models\Registration;
use App\Models\Submission;
use App\Models\User;
use App\Notifications\ConferenceMail;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

/**
 * Works out who deserves a certificate and issues the missing ones, so the
 * same button can be pressed again when more people qualify.
 */
class CertificateIssuer
{
    /**
     * People who qualify and have no certificate yet. A revoked certificate
     * still counts: issuing again must not undo that decision.
     *
     * @return Collection<int, array{name: string, email: string, submission_id: int|null, paper_title: string|null}>
     */
    public static function missing(Conference $conference, CertificateType $type): Collection
    {
        $key = fn (string $email, ?int $submission) => Str::lower($email).'#'.$submission;
        $issued = $conference->certificates()->where('type', $type)->get()
            ->map(fn (Certificate $certificate) => $key($certificate->email, $certificate->submission_id));

        return self::eligible($conference, $type)
            ->reject(fn (array $person) => $issued->contains($key($person['email'], $person['submission_id'])))
            ->values();
    }

    /** @return Collection<int, array{name: string, email: string, submission_id: int|null, paper_title: string|null}> */
    private static function eligible(Conference $conference, CertificateType $type): Collection
    {
        $person = fn (string $name, string $email, ?Submission $submission = null) => [
            'name' => $name,
            'email' => $email,
            'submission_id' => $submission?->id,
            'paper_title' => $submission?->title,
        ];

        return match ($type) {
            // One per listed author and accepted paper.
            CertificateType::Author => $conference->submissions()
                ->where('status', SubmissionStatus::Accepted)
                ->orderBy('number')
                ->get()
                ->toBase()
                ->flatMap(fn (Submission $submission) => array_map(
                    fn (array $author) => $person($author['name'], $author['email'], $submission),
                    $submission->authors,
                )),
            CertificateType::Reviewer => User::query()
                ->whereHas('reviews', fn (Builder $query) => $query
                    ->whereNotNull('submitted_at')
                    ->whereRelation('submission', 'conference_id', $conference->id))
                ->orderBy('name')
                ->get()
                ->toBase()
                ->map(fn (User $user) => $person($user->name, $user->email)),
            CertificateType::Participant => $conference->registrations()
                ->with('user')
                ->where('status', RegistrationStatus::Confirmed)
                ->whereNotNull('attended_at')
                ->get()
                ->toBase()
                ->map(fn (Registration $registration) => $person($registration->name, $registration->user->email))
                ->unique(fn (array $participant) => Str::lower($participant['email']))
                ->values(),
        };
    }

    public static function issue(Conference $conference, CertificateType $type): int
    {
        return DB::transaction(function () use ($conference, $type) {
            $missing = self::missing($conference, $type);

            foreach ($missing as $person) {
                $certificate = $conference->certificates()->create([...$person, 'type' => $type, 'code' => Str::lower(Str::random(20))]);
                $certificate->setRelation('conference', $conference);
                self::send($certificate);
            }

            return $missing->count();
        });
    }

    public static function send(Certificate $certificate): void
    {
        $conference = $certificate->conference;

        // By address: co-authors often have no account.
        Notification::route('mail', $certificate->email)->notify(
            new ConferenceMail($conference, 'certificate', [], $certificate->url(), $conference->default_locale),
        );
        $certificate->update(['sent_at' => now()]);
    }
}
