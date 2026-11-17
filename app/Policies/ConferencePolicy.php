<?php

namespace App\Policies;

use App\Models\Conference;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class ConferencePolicy
{
    /** See a conference site before it is published. */
    public function preview(User $user, Conference $conference): bool
    {
        return $conference->establishment->hasMember($user);
    }

    /**
     * Edit a conference. Outsiders get a 404, not a 403, so conference ids
     * from other establishments cannot be probed.
     */
    public function update(User $user, Conference $conference): Response
    {
        return $conference->establishment->hasMember($user)
            ? Response::allow()
            : Response::denyAsNotFound();
    }
}
