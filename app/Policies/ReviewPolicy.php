<?php

namespace App\Policies;

use App\Models\Review;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/** A review belongs to its reviewer only; it is a 404 for anyone else. */
class ReviewPolicy
{
    public function view(User $user, Review $review): Response
    {
        return $review->user_id === $user->id && $review->declined_at === null
            ? Response::allow()
            : Response::denyAsNotFound();
    }

    /** Reviews can be written and corrected until their round is decided. */
    public function update(User $user, Review $review): Response
    {
        if (($view = $this->view($user, $review))->denied()) {
            return $view;
        }

        return $review->isOpen()
            ? Response::allow()
            : Response::deny('Cet article n’est plus en évaluation.');
    }

    /** Say no to an assignment, as long as no review was sent. */
    public function decline(User $user, Review $review): Response
    {
        if (($update = $this->update($user, $review))->denied()) {
            return $update;
        }

        return $review->isPending() ? Response::allow() : Response::deny('Cette évaluation est déjà rendue.');
    }
}
