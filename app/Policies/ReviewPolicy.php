<?php

namespace App\Policies;

use App\Enums\SubmissionStatus;
use App\Models\Review;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/** A review belongs to its reviewer only; it is a 404 for anyone else. */
class ReviewPolicy
{
    public function view(User $user, Review $review): Response
    {
        return $review->user_id === $user->id ? Response::allow() : Response::denyAsNotFound();
    }

    /** Reviews can be written and corrected until the paper is decided. */
    public function update(User $user, Review $review): Response
    {
        if ($review->user_id !== $user->id) {
            return Response::denyAsNotFound();
        }

        return $review->submission->status === SubmissionStatus::UnderReview
            ? Response::allow()
            : Response::deny('Cet article n’est plus en évaluation.');
    }
}
