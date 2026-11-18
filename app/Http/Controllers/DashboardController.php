<?php

namespace App\Http\Controllers;

use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Establishment;
use App\Models\Review;
use App\Models\Submission;
use App\Support\Admin\PublicationChecklist;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The home of the back office: reviews to write, the user's own papers,
 * and every conference of the establishments they belong to.
 */
class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $establishments = $request->user()->establishments()
            ->with(['conferences' => fn ($query) => $query->orderByDesc('starts_on')])
            ->orderBy('name')
            ->get();

        $user = $request->user();

        $reviews = $user->reviews()
            ->whereNull('submitted_at')
            ->whereRelation('submission', 'status', SubmissionStatus::UnderReview)
            ->with('submission.conference')
            ->orderBy('due_on')
            ->get();

        $submissions = $user->submissions()
            ->with('conference.establishment')
            ->latest('id')
            ->get();

        return Inertia::render('dashboard', [
            // Reviews still to write, soonest deadline first.
            'pendingReviews' => $reviews->map(fn (Review $review) => [
                'id' => $review->id,
                'dueOn' => $review->due_on->toDateString(),
                'title' => $review->submission->title,
                'conference' => $review->submission->conference->acronym,
            ]),
            // The user's own papers, across conferences.
            'submissions' => $submissions->map(fn (Submission $submission) => [
                'id' => $submission->id,
                'number' => $submission->number,
                'title' => $submission->title,
                'status' => $submission->status->value,
                'conference' => $submission->conference->acronym,
                'url' => $submission->conference->path().'/submissions/'.$submission->id,
            ]),
            'establishments' => $establishments->map(fn (Establishment $establishment) => [
                'id' => $establishment->id,
                'name' => $establishment->name,
                'city' => $establishment->city,
                'conferences' => $establishment->conferences->map(function (Conference $conference) use ($establishment) {
                    $conference->setRelation('establishment', $establishment);
                    $checklist = PublicationChecklist::for($conference);

                    return [
                        'id' => $conference->id,
                        'acronym' => $conference->acronym,
                        'name' => $conference->translate('name', $conference->default_locale),
                        'published' => $conference->isPublished(),
                        'path' => $conference->path(),
                        'startsOn' => $conference->starts_on->toDateString(),
                        'endsOn' => $conference->ends_on->toDateString(),
                        'updatedAt' => $conference->updated_at?->toIso8601String(),
                        'missing' => collect($checklist)->where('required', true)->where('done', false)->count(),
                    ];
                }),
            ]),
        ]);
    }
}
