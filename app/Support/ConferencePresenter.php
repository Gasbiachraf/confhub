<?php

namespace App\Support;

use App\Models\Committee;
use App\Models\CommitteeMember;
use App\Models\Conference;
use App\Models\Fee;
use App\Models\Monument;
use App\Models\ProgrammeSession;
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
            'establishment' => [
                'name' => $conference->establishment->name,
                'website' => $conference->establishment->website,
            ],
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
            ['key' => 'submission', 'date' => $conference->submission_deadline->toDateString()],
            ['key' => 'notification', 'date' => $conference->notification_date->toDateString()],
            ['key' => 'finalVersion', 'date' => $conference->final_version_deadline->toDateString()],
            ['key' => 'event', 'date' => $conference->starts_on->toDateString()],
        ];
    }

    /** @return Collection<int, array<string, mixed>> */
    public static function topics(Conference $conference): Collection
    {
        return $conference->topics->map(fn (Topic $topic) => [
            'id' => $topic->id,
            'name' => $topic->translate('name'),
            'description' => $topic->translate('description'),
        ]);
    }

    /** @return Collection<int, array<string, mixed>> */
    public static function fees(Conference $conference): Collection
    {
        return $conference->fees->map(fn (Fee $fee) => [
            'id' => $fee->id,
            'category' => $fee->category->value,
            'amount' => $fee->amount,
            'description' => $fee->translate('description'),
        ]);
    }

    /** @return Collection<int, array<string, mixed>> */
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
     * @return Collection<int, array<string, mixed>>
     */
    public static function programme(Conference $conference): Collection
    {
        return $conference->sessions
            ->groupBy(fn (ProgrammeSession $session) => $session->day->toDateString())
            ->map(fn (Collection $sessions, string $day) => [
                'date' => $day,
                'sessions' => $sessions->map(fn (ProgrammeSession $session) => [
                    'id' => $session->id,
                    'startsAt' => substr($session->starts_at, 0, 5),
                    'endsAt' => substr($session->ends_at, 0, 5),
                    'type' => $session->type->value,
                    'title' => $session->translate('title'),
                    'speaker' => $session->speaker,
                    'location' => $session->translate('location'),
                    'description' => $session->translate('description'),
                ])->values(),
            ])
            ->values();
    }

    /** Public URL of an uploaded image; external URLs are kept as they are. */
    public static function imageUrl(?string $path): ?string
    {
        if ($path === null || str_starts_with($path, 'http')) {
            return $path;
        }

        return Storage::disk('public')->url($path);
    }

    /** @return Collection<int, array<string, mixed>> */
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
