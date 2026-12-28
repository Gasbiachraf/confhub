<?php

namespace App\Support;

use App\Enums\SessionType;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\ProgrammeSession;
use App\Models\Submission;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Turns accepted papers that are not in the programme yet into sessions,
 * one special session or topic at a time, placed after what is already planned each day.
 */
class SessionBuilder
{
    /** @return Collection<int, Submission> Accepted papers without a session. */
    public static function waiting(Conference $conference): Collection
    {
        return $conference->submissions()
            ->with(['topic', 'specialSession'])
            ->where('status', SubmissionStatus::Accepted)
            ->whereNull('programme_session_id')
            // Special sessions first, then the papers of each topic.
            ->orderByRaw('special_session_id is null')
            ->orderBy('special_session_id')
            ->orderBy('topic_id')
            ->orderBy('number')
            ->get()
            ->toBase();
    }

    /**
     * @param  array{day: string, starts_at: string, ends_at: string, minutes: int, per_session: int, pause: int}  $plan
     * @return array{sessions: int, papers: int, left: int}
     */
    public static function build(Conference $conference, array $plan): array
    {
        return DB::transaction(function () use ($conference, $plan) {
            $waiting = self::waiting($conference);
            $taken = $conference->sessions()->get()
                ->groupBy(fn (ProgrammeSession $session) => $session->day->toDateString())
                ->map(fn (Collection $sessions) => $sessions->map(fn (ProgrammeSession $session) => [
                    self::minutes($session->starts_at),
                    self::minutes($session->ends_at),
                ])->all())
                ->all();

            $day = $conference->starts_on->max($plan['day']);
            $cursor = self::minutes($plan['starts_at']);
            $sessions = 0;
            $papers = 0;

            $groups = $waiting->groupBy(fn (Submission $paper) => $paper->special_session_id
                ? "session-{$paper->special_session_id}"
                : "topic-{$paper->topic_id}");

            foreach ($groups as $group) {
                $chunks = $group->chunk($plan['per_session'])->values();

                foreach ($chunks as $index => $chunk) {
                    $length = $chunk->count() * $plan['minutes'];

                    // Next free slot, moving to the next morning when a day is full.
                    while (true) {
                        if ($cursor + $length > self::minutes($plan['ends_at'])) {
                            $day = $day->addDay();
                            $cursor = self::minutes($plan['starts_at']);

                            if ($day->gt($conference->ends_on) || $length > self::minutes($plan['ends_at']) - $cursor) {
                                return ['sessions' => $sessions, 'papers' => $papers, 'left' => $waiting->count() - $papers];
                            }
                        }

                        $clash = collect($taken[$day->toDateString()] ?? [])
                            ->first(fn (array $slot) => $cursor < $slot[1] && $cursor + $length > $slot[0]);

                        if (! $clash) {
                            break;
                        }

                        $cursor = $clash[1];
                    }

                    $session = $conference->sessions()->create([
                        'day' => $day->toDateString(),
                        'starts_at' => self::clock($cursor),
                        'ends_at' => self::clock($cursor + $length),
                        'type' => SessionType::Session,
                        'special_session_id' => $chunk->first()->special_session_id,
                        'title' => self::title($conference, $chunk->first(), $index + 1, $chunks->count()),
                    ]);

                    foreach ($chunk->values() as $position => $paper) {
                        $paper->update(['programme_session_id' => $session->id, 'session_position' => $position]);
                    }

                    $sessions++;
                    $papers += $chunk->count();
                    $cursor += $length + $plan['pause'];
                }
            }

            return ['sessions' => $sessions, 'papers' => $papers, 'left' => 0];
        });
    }

    /** @return array<string, string> The special session or topic in every language, numbered when it needs several sessions. */
    private static function title(Conference $conference, Submission $paper, int $part, int $parts): array
    {
        $names = $paper->specialSession->title ?? $paper->topic->name ?? [$conference->default_locale => 'Session'];

        return array_map(fn (string $name) => $parts > 1 ? "{$name} ({$part}/{$parts})" : $name, $names);
    }

    private static function minutes(string $time): int
    {
        [$hours, $minutes] = explode(':', $time);

        return (int) $hours * 60 + (int) $minutes;
    }

    private static function clock(int $minutes): string
    {
        return sprintf('%02d:%02d', intdiv($minutes, 60), $minutes % 60);
    }
}
