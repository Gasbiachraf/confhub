<?php

namespace App\Support;

use App\Models\Committee;
use App\Models\CommitteeMember;
use App\Models\Conference;
use App\Models\Fee;
use App\Models\Monument;
use App\Models\Partner;
use App\Models\ProgrammeSession;
use App\Models\Speaker;
use App\Models\SpecialSession;
use App\Models\Submission;
use App\Models\Topic;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Storage;

/**
 * Builds the props sent to the public conference pages.
 *
 * Everything the browser receives about a conference goes through here, in
 * the active locale, so what is exposed is decided in one place.
 */
class ConferencePresenter
{
    /**
     * Shared with every page of a conference site.
     *
     * @return array<string, mixed>
     */
    public static function summary(Conference $conference): array
    {
        $locale = app()->getLocale();

        return [
            'acronym' => $conference->acronym,
            'name' => $conference->translate('name'),
            'tagline' => $conference->translate('tagline'),
            'path' => $conference->path(),
            'published' => $conference->isPublished(),
            'accentColor' => $conference->accent_color,
            'coverImage' => self::imageUrl($conference->cover_image_path),
            'locale' => $locale,
            'locales' => $conference->locales,
            'direction' => $locale === 'ar' ? 'rtl' : 'ltr',
            'currency' => $conference->currency,
            'contactEmail' => $conference->contact_email,
            'venue' => $conference->translate('venue'),
            'city' => $conference->translate('city_name'),
            'startsOn' => $conference->starts_on->toDateString(),
            'endsOn' => $conference->ends_on->toDateString(),
            'submissionsOpen' => $conference->acceptsSubmissions(),
            'registrationOpen' => $conference->acceptsRegistrations(),
            'establishment' => [
                'name' => $conference->establishment->name,
                'website' => $conference->establishment->website,
            ],
        ];
    }

    /**
     * What the layout of the site needs on every page: which optional pages
     * have something to show, and the partners. Kept out of summary(), which
     * the platform's directory calls for every conference.
     *
     * @return array<string, mixed>
     */
    public static function layout(Conference $conference): array
    {
        return [
            'partners' => self::partners($conference),
            'hasSpeakers' => $conference->speakers()->exists(),
            'hasGuidelines' => $conference->min_pages !== null
                || $conference->max_pages !== null
                || $conference->template_path !== null
                || $conference->translate('guidelines') !== null,
        ];
    }

    /**
     * What a paper must respect.
     *
     * @return array<string, mixed>
     */
    public static function paperRules(Conference $conference): array
    {
        return [
            'minPages' => $conference->min_pages,
            'maxPages' => $conference->max_pages,
            'guidelines' => $conference->translate('guidelines'),
            'templateUrl' => $conference->template_path ? url($conference->path().'/documents/template') : null,
            'templateName' => $conference->template_name,
        ];
    }

    /**
     * The milestones of the call for papers, in order.
     *
     * @return list<array{key: string, date: string}>
     */
    public static function keyDates(Conference $conference): array
    {
        return [
            ...($conference->abstract_deadline ? [['key' => 'abstract', 'date' => $conference->abstract_deadline->toDateString()]] : []),
            ['key' => 'submission', 'date' => $conference->submission_deadline->toDateString()],
            ['key' => 'notification', 'date' => $conference->notification_date->toDateString()],
            ['key' => 'finalVersion', 'date' => $conference->final_version_deadline->toDateString()],
            ['key' => 'event', 'date' => $conference->starts_on->toDateString()],
        ];
    }

    /** @return Collection<int, covariant array<string, mixed>> */
    public static function topics(Conference $conference): Collection
    {
        return $conference->topics->map(fn (Topic $topic) => [
            'id' => $topic->id,
            'name' => $topic->translate('name'),
            'description' => $topic->translate('description'),
        ]);
    }

    /** @return Collection<int, covariant array<string, mixed>> */
    public static function fees(Conference $conference): Collection
    {
        return $conference->fees->map(fn (Fee $fee) => [
            'id' => $fee->id,
            'category' => $fee->category->value,
            'amount' => $fee->amount,
            'lateAmount' => $conference->early_until ? $fee->late_amount : null,
            'secondAmount' => $conference->second_currency ? $fee->second_amount : null,
            'secondLateAmount' => $conference->second_currency && $conference->early_until ? $fee->second_late_amount : null,
            'description' => $fee->translate('description'),
        ]);
    }

    /**
     * The rules that change what a participant pays.
     *
     * @return array<string, mixed>
     */
    public static function feeRules(Conference $conference): array
    {
        return [
            'currency' => $conference->currency,
            'secondCurrency' => $conference->second_currency,
            'earlyUntil' => $conference->early_until?->toDateString(),
            'late' => FeeCalculator::isLate($conference),
            'memberOrganisation' => $conference->member_discount ? $conference->member_organisation : null,
            'memberDiscount' => $conference->member_discount,
            'offersOnline' => $conference->offers_online,
            'inPersonExtra' => $conference->offers_online ? $conference->in_person_extra : null,
            'secondInPersonExtra' => $conference->offers_online && $conference->second_currency ? $conference->second_in_person_extra : null,
        ];
    }

    /** @return Collection<int, covariant array<string, mixed>> */
    public static function speakers(Conference $conference): Collection
    {
        return $conference->speakers->map(fn (Speaker $speaker) => [
            'id' => $speaker->id,
            'name' => $speaker->name,
            'affiliation' => $speaker->affiliation,
            'country' => $speaker->country,
            'talkTitle' => $speaker->translate('talk_title'),
            'bio' => $speaker->translate('bio'),
            'image' => self::imageUrl($speaker->image_path),
        ]);
    }

    /** @return Collection<int, covariant array<string, mixed>> */
    public static function partners(Conference $conference): Collection
    {
        return $conference->partners->map(fn (Partner $partner) => [
            'id' => $partner->id,
            'name' => $partner->name,
            'kind' => $partner->kind->value,
            'website' => $partner->website,
            'image' => self::imageUrl($partner->image_path),
        ]);
    }

    /** @return Collection<int, covariant array<string, mixed>> */
    public static function specialSessions(Conference $conference): Collection
    {
        return $conference->specialSessions()->with('slots')->get()->toBase()->map(fn (SpecialSession $session) => [
            'id' => $session->id,
            'title' => $session->translate('title'),
            'description' => $session->translate('description'),
            'chair' => $session->chair,
            'chairAffiliation' => $session->chair_affiliation,
            'contactEmail' => $session->contact_email,
            'slots' => $session->slots->map(fn (ProgrammeSession $slot) => [
                'id' => $slot->id,
                'day' => $slot->day->toDateString(),
                'startsAt' => substr($slot->starts_at, 0, 5),
                'endsAt' => substr($slot->ends_at, 0, 5),
                'location' => $slot->translate('location'),
            ]),
        ]);
    }

    /** @return Collection<int, covariant array<string, mixed>> */
    public static function committees(Conference $conference): Collection
    {
        return $conference->committees->map(fn (Committee $committee) => [
            'id' => $committee->id,
            'type' => $committee->type->value,
            'members' => $committee->members->map(fn (CommitteeMember $member) => [
                'id' => $member->id,
                'name' => $member->name,
                'affiliation' => $member->affiliation,
                'country' => $member->country,
                'role' => $member->translate('role'),
            ]),
        ]);
    }

    /**
     * Sessions grouped by day, each day in chronological order.
     *
     * @return Collection<int, covariant array<string, mixed>>
     */
    public static function programme(Conference $conference): Collection
    {
        return $conference->sessions()->with('papers')->get()->toBase()
            ->groupBy(fn (ProgrammeSession $session) => $session->day->toDateString())
            ->map(fn (Collection $sessions, int|string $day) => [
                'date' => (string) $day,
                'sessions' => $sessions->map(self::session(...))->values(),
            ])
            ->values();
    }

    /** @return array<string, mixed> */
    private static function session(ProgrammeSession $session): array
    {
        return [
            'id' => $session->id,
            'startsAt' => substr($session->starts_at, 0, 5),
            'endsAt' => substr($session->ends_at, 0, 5),
            'type' => $session->type->value,
            'specialSessionId' => $session->special_session_id,
            'title' => $session->translate('title'),
            'speaker' => $session->speaker,
            'location' => $session->translate('location'),
            'description' => $session->translate('description'),
            'papers' => $session->papers->map(fn (Submission $paper) => [
                'id' => $paper->id,
                'title' => $paper->title,
                'authors' => collect($paper->authors)->pluck('name')->join(', '),
            ]),
        ];
    }

    /** Public URL of an uploaded image; external URLs are kept as they are. */
    public static function imageUrl(?string $path): ?string
    {
        if ($path === null || str_starts_with($path, 'http')) {
            return $path;
        }

        return Storage::disk('public')->url($path);
    }

    /** @return Collection<int, covariant array<string, mixed>> */
    public static function monuments(Conference $conference): Collection
    {
        return $conference->monuments->map(fn (Monument $monument) => [
            'id' => $monument->id,
            'name' => $monument->translate('name'),
            'description' => $monument->translate('description'),
            'image' => self::imageUrl($monument->image_path),
        ]);
    }
}
