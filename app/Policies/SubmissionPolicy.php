<?php

namespace App\Policies;

use App\Enums\SubmissionStatus;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Who may see a paper: its author, the organising establishment, and the
 * reviewers it is assigned to. Everyone else gets a 404, so paper ids
 * cannot be probed.
 */
class SubmissionPolicy
{
    public function view(User $user, Submission $submission): Response
    {
        $allowed = $submission->user_id === $user->id
            || $submission->conference->establishment->hasMember($user)
            || $submission->reviews()->where('user_id', $user->id)->exists();

        return $allowed ? Response::allow() : Response::denyAsNotFound();
    }

    /** Authors can withdraw a paper until it is decided. */
    public function withdraw(User $user, Submission $submission): bool
    {
        return $submission->user_id === $user->id && $submission->status->isOpen();
    }

    /** The final (camera-ready) version, once the paper is accepted. */
    public function uploadFinal(User $user, Submission $submission): bool
    {
        return $submission->user_id === $user->id && $submission->status === SubmissionStatus::Accepted;
    }
}
