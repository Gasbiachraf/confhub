<?php

namespace App\Http\Controllers;

use App\Support\ConferencePresenter;
use App\Tenancy\Tenant;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The public site of one conference. Every query goes through the
 * conference resolved by the ResolveConference middleware.
 */
class ConferenceSiteController extends Controller
{
    public function __construct(private Tenant $tenant) {}

    public function home(): Response
    {
        $conference = $this->tenant->conference();

        return Inertia::render('conference/home', [
            'description' => $conference->translate('description'),
            'keyDates' => ConferencePresenter::keyDates($conference),
            'topics' => ConferencePresenter::topics($conference),
            'fees' => ConferencePresenter::fees($conference),
        ]);
    }

    public function programme(): Response
    {
        return Inertia::render('conference/programme', [
            'days' => ConferencePresenter::programme($this->tenant->conference()),
        ]);
    }

    public function fees(): Response
    {
        $conference = $this->tenant->conference();

        return Inertia::render('conference/fees', [
            'fees' => ConferencePresenter::fees($conference),
            'keyDates' => ConferencePresenter::keyDates($conference),
        ]);
    }

    public function committees(): Response
    {
        $conference = $this->tenant->conference()->load('committees.members');

        return Inertia::render('conference/committees', [
            'committees' => ConferencePresenter::committees($conference),
        ]);
    }

    public function city(): Response
    {
        $conference = $this->tenant->conference();

        return Inertia::render('conference/city', [
            'cityDescription' => $conference->translate('city_description'),
            'monuments' => ConferencePresenter::monuments($conference),
        ]);
    }
}
