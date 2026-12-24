<?php

namespace App\Policies;

use App\Enums\CopyrightStatus;
use App\Enums\SubmissionStatus;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Who may see a paper: its author, its organisers, and the reviewers it is
 * assigned to. Everyone else gets a 404, so paper ids cannot be probed.
 */
class SubmissionPolicy
{
    public function view(User $user, Submission $submission): Response
    {
        // A reviewer who declined no longer has access.
        $allowed = $this->isOwnerOrOrganiser($user, $submission)
            || $submission->reviews()->where('user_id', $user->id)->whereNull('declined_at')->exists();

        return $allowed ? Response::allow() : Response::denyAsNotFound();
    }

    /** Files that name the authors: never for reviewers. */
    public function viewSigned(User $user, Submission $submission): Response
    {
        return $this->isOwnerOrOrganiser($user, $submission) ? Response::allow() : Response::denyAsNotFound();
    }

    /** Authors can correct a paper until the deadline, unless reviewers already have it. */
    public function edit(User $user, Submission $submission): bool
    {
        return $submission->user_id === $user->id
            && $submission->status === SubmissionStatus::Submitted
            && $submission->conference->acceptsEdits();
    }

    /** Authors can withdraw a paper until it is decided. */
    public function withdraw(User $user, Submission $submission): bool
    {
        return $submission->user_id === $user->id && $submission->status->isOpen();
    }

    /** Send the revised paper the committee asked for, on time. */
    public function revise(User $user, Submission $submission): bool
    {
        $revision = $submission->openRevision();

        return $submission->user_id === $user->id
            && $submission->status === SubmissionStatus::RevisionRequested
            && $revision !== null
            && ! $revision->isLate();
    }

    /** The final (camera-ready) version, once accepted and until its deadline. */
    public function uploadFinal(User $user, Submission $submission): bool
    {
        return $submission->user_id === $user->id
            && $submission->status === SubmissionStatus::Accepted
            && $submission->conference->acceptsFinalVersions();
    }

    /** The signed copyright form, until the organisers approve it. */
    public function uploadCopyright(User $user, Submission $submission): bool
    {
        return $submission->user_id === $user->id
            && $submission->status === SubmissionStatus::Accepted
            && $submission->conference->copyright_required
            && $submission->copyright_status !== CopyrightStatus::Approved;
    }

    private function isOwnerOrOrganiser(User $user, Submission $submission): bool
    {
        return $submission->user_id === $user->id || $submission->conference->isManagedBy($user);
    }
}
