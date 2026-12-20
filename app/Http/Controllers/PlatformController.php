<?php

namespace App\Http\Controllers;

use App\Models\Conference;
use App\Support\ConferencePresenter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The platform's own public pages (not a conference site): the landing page
 * for every audience and the directory of published conferences.
 */
class PlatformController extends Controller
{
    /** Conferences previewed on the landing page. */
    private const PREVIEW = 3;

    public function home(): Response
    {
        return Inertia::render('welcome', [
            'upcoming' => $this->present(
                $this->published()->whereDate('ends_on', '>=', today())->limit(self::PREVIEW)->get(),
            ),
        ]);
    }

    public function conferences(): Response
    {
        [$upcoming, $past] = $this->published()->get()
            ->partition(fn (Conference $conference) => $conference->ends_on->gte(today()));

        return Inertia::render('platform/conferences', [
            'upcoming' => $this->present($upcoming),
            'past' => $this->present($past->sortByDesc('starts_on')),
        ]);
    }

    /** @return Builder<Conference> */
    private function published(): Builder
    {
        return Conference::query()
            ->where('status', 'published')
            ->with('establishment')
            ->orderBy('starts_on');
    }

    /**
     * @param  Collection<int, Conference>  $conferences
     * @return list<array<string, mixed>>
     */
    private function present(Collection $conferences): array
    {
        return $conferences
            ->map(fn (Conference $conference) => ConferencePresenter::summary($conference))
            ->values()
            ->all();
    }
}
