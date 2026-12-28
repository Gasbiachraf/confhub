<?php

namespace App\Http\Controllers;

use App\Support\ConferencePresenter;
use App\Support\FeeCalculator;
use App\Support\PrivateFile;
use App\Tenancy\Tenant;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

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
            'late' => FeeCalculator::isLate($conference),
            'speakers' => ConferencePresenter::speakers($conference),
            'specialSessions' => ConferencePresenter::specialSessions($conference),
            'cityDescription' => $conference->translate('city_description'),
            'monuments' => ConferencePresenter::monuments($conference),
        ]);
    }

    public function speakers(): Response
    {
        return Inertia::render('conference/speakers', [
            'speakers' => ConferencePresenter::speakers($this->tenant->conference()),
        ]);
    }

    public function guidelines(): Response
    {
        $conference = $this->tenant->conference();

        return Inertia::render('conference/guidelines', [
            'rules' => ConferencePresenter::paperRules($conference),
            'keyDates' => ConferencePresenter::keyDates($conference),
        ]);
    }

    /** The paper template and the copyright form, for authors to download. */
    public function document(string $document): StreamedResponse
    {
        $conference = $this->tenant->conference();

        return $document === 'template'
            ? PrivateFile::download($conference->template_path, $conference->template_name ?? 'template')
            : PrivateFile::download($conference->copyright_form_path, $conference->copyright_form_name ?? 'copyright');
    }

    public function programme(): Response
    {
        $conference = $this->tenant->conference();

        return Inertia::render('conference/programme', [
            'days' => ConferencePresenter::programme($conference),
            'specialSessions' => ConferencePresenter::specialSessions($conference),
        ]);
    }

    public function fees(): Response
    {
        $conference = $this->tenant->conference();

        return Inertia::render('conference/fees', [
            'fees' => ConferencePresenter::fees($conference),
            'rules' => ConferencePresenter::feeRules($conference),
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
