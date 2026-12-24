<?php

namespace App\Http\Controllers\Conference;

use App\Enums\AttendanceMode;
use App\Enums\FeeCategory;
use App\Enums\RegistrationStatus;
use App\Enums\SubmissionStatus;
use App\Http\Controllers\Controller;
use App\Models\Fee;
use App\Models\Registration;
use App\Notifications\ConferenceMail;
use App\Support\ConferencePresenter;
use App\Support\FeeCalculator;
use App\Support\PrivateFile;
use App\Support\RegistrationPresenter;
use App\Tenancy\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * Registering for a conference. The browser shows an estimate, but the
 * amount saved is always worked out here from the conference's own prices.
 * Nothing is paid on the platform yet: organisers confirm by hand.
 */
class RegistrationController extends Controller
{
    private const PROOF = ['file', 'mimes:pdf,jpg,jpeg,png', 'max:5120'];

    public function __construct(private Tenant $tenant) {}

    public function show(Request $request): Response
    {
        $conference = $this->tenant->conference();
        $user = $request->user();

        return Inertia::render('conference/register', [
            'open' => $conference->acceptsRegistrations(),
            'closesOn' => $conference->registration_closes_on?->toDateString(),
            'note' => $conference->translate('registration_note'),
            'fees' => ConferencePresenter::fees($conference),
            'rules' => ConferencePresenter::feeRules($conference),
            'papers' => $user->submissions()
                ->where('conference_id', $conference->id)
                ->where('status', SubmissionStatus::Accepted)
                ->orderBy('number')
                ->get(['id', 'number', 'title']),
            'participant' => ['name' => $user->name, 'affiliation' => $user->affiliation],
            'registrations' => $user->registrations()
                ->where('conference_id', $conference->id)
                ->with('submission')
                ->latest('id')
                ->get()
                ->map(fn (Registration $registration) => RegistrationPresenter::forParticipant($registration)),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $conference = $this->tenant->conference();
        $user = $request->user();

        if (! $conference->acceptsRegistrations()) {
            return $this->back('registration_closed', 'error');
        }

        $category = FeeCategory::tryFrom((string) $request->input('category'));
        $member = $request->boolean('member') && $conference->member_discount !== null;

        $validator = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:160'],
            'affiliation' => ['nullable', 'string', 'max:200'],
            'country' => ['nullable', 'string', 'max:80'],
            'category' => ['required', Rule::in($conference->fees->map(fn (Fee $fee) => $fee->category->value))],
            'attendance' => ['required', Rule::in($conference->offers_online ? ['in_person', 'online'] : ['in_person'])],
            'currency' => ['required', Rule::in(array_filter([$conference->currency, $conference->second_currency]))],
            'submission_id' => [
                'nullable', 'integer',
                Rule::exists('submissions', 'id')
                    ->where('conference_id', $conference->id)
                    ->where('user_id', $user->id)
                    ->where('status', SubmissionStatus::Accepted->value),
            ],
            'student_proof' => [$category === FeeCategory::Student ? 'required' : 'exclude', ...self::PROOF],
            'member_proof' => [$member ? 'required' : 'exclude', ...self::PROOF],
        ], [
            'student_proof.required' => __('submissions.rules.proof'),
            'member_proof.required' => __('submissions.rules.proof'),
            'student_proof.mimes' => __('submissions.rules.proof_type'),
            'member_proof.mimes' => __('submissions.rules.proof_type'),
        ]);

        $quote = null;
        $validator->after(function ($validator) use ($conference, $user, $category, $member, $request, &$quote) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $quote = FeeCalculator::quote(
                $conference,
                $conference->fees->firstWhere('category', $category),
                AttendanceMode::from($request->input('attendance')),
                $member,
                $request->input('currency'),
            );

            if ($quote === null) {
                $validator->errors()->add('category', __('submissions.rules.category'));
            }

            // One registration per paper, and one without a paper.
            $taken = $conference->registrations()
                ->where('user_id', $user->id)
                ->where('submission_id', $request->input('submission_id'))
                ->whereIn('status', [RegistrationStatus::Pending, RegistrationStatus::Confirmed])
                ->exists();

            if ($taken) {
                $validator->errors()->add('submission_id', __('submissions.rules.registered'));
            }
        });

        $data = $validator->validate();
        $files = [];

        foreach (['student_proof', 'member_proof'] as $proof) {
            if ($request->hasFile($proof) && isset($data[$proof])) {
                $files[$proof.'_path'] = PrivateFile::store($data[$proof], "registrations/{$conference->id}");
            }
        }

        try {
            DB::transaction(function () use ($conference, $user, $data, $files, $member, $quote) {
                $registration = $conference->registrations()->create([
                    'user_id' => $user->id,
                    'submission_id' => $data['submission_id'] ?? null,
                    'number' => (int) $conference->registrations()->lockForUpdate()->max('number') + 1,
                    'name' => $data['name'],
                    'affiliation' => $data['affiliation'] ?? null,
                    'country' => $data['country'] ?? null,
                    'category' => $data['category'],
                    'attendance' => $data['attendance'],
                    'member' => $member,
                    ...$files,
                    ...$quote,
                    'status' => RegistrationStatus::Pending,
                    'locale' => app()->getLocale(),
                ]);
                $registration->setRelation('conference', $conference);

                $user->notify(ConferenceMail::forParticipant('registration_received', $registration));
            });
        } catch (Throwable $exception) {
            Storage::disk('local')->delete(array_values($files));

            throw $exception;
        }

        return $this->back('registered');
    }

    /** Participants can take back a registration that was not confirmed yet. */
    public function cancel(Request $request, string $registration): RedirectResponse
    {
        $own = $request->user()->registrations()
            ->where('conference_id', $this->tenant->conference()->id)
            ->where('status', RegistrationStatus::Pending)
            ->findOrFail((int) $registration);

        $own->update(['status' => RegistrationStatus::Cancelled]);

        return $this->back('registration_cancelled');
    }

    private function back(string $message, string $type = 'success'): RedirectResponse
    {
        Inertia::flash('toast', ['type' => $type, 'message' => __("submissions.flash.{$message}")]);

        return redirect($this->tenant->conference()->path().'/register');
    }
}
