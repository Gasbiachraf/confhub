<?php

namespace App\Http\Middleware;

use App\Models\Establishment;
use App\Support\ConferencePresenter;
use App\Tenancy\Tenant;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Turns /{establishment}/{conference} into the current tenant.
 *
 * This is the only place that maps a URL to a conference. Moving to
 * subdomains or custom domains later means changing how the two slugs are
 * read here, and nothing else.
 */
class ResolveConference
{
    public function __construct(private Tenant $tenant) {}

    public function handle(Request $request, Closure $next): Response
    {
        $route = $request->route();
        $establishmentSlug = (string) $route->originalParameter('establishment');
        $conferenceSlug = (string) $route->originalParameter('conference');

        $establishment = Establishment::where('slug', $establishmentSlug)->firstOrFail();

        // Scoped through the establishment: a conference slug that exists
        // under another establishment is a 404 here.
        $conference = $establishment->conferences()->where('slug', $conferenceSlug)->firstOrFail();
        $conference->setRelation('establishment', $establishment);

        // Drafts answer 404, not 403, so their existence is not revealed.
        if (! $conference->isPublished() && ! $request->user()?->can('preview', $conference)) {
            abort(404);
        }

        $this->tenant->set($conference);
        $this->applyLocale($request);

        // Controllers read the tenant, not the raw slugs; generated URLs keep them.
        $route->forgetParameter('establishment');
        $route->forgetParameter('conference');
        URL::defaults(['establishment' => $establishmentSlug, 'conference' => $conferenceSlug]);

        Inertia::share('conference', fn () => [
            ...ConferencePresenter::summary($conference),
            ...ConferencePresenter::layout($conference),
        ]);

        return $next($request);
    }

    private function applyLocale(Request $request): void
    {
        $conference = $this->tenant->conference();
        $sessionKey = 'conference_locale.'.$conference->id;

        $requested = $request->query('lang');

        if (is_string($requested) && in_array($requested, $conference->locales, true)) {
            $request->session()->put($sessionKey, $requested);
        }

        $locale = $request->session()->get($sessionKey);

        if (! in_array($locale, $conference->locales, true)) {
            $locale = $conference->default_locale;
        }

        app()->setLocale($locale);
        config(['app.fallback_locale' => $conference->default_locale]);
    }
}
