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
        return $conference->isManagedBy($user);
    }

    /**
     * Run a conference: members of the establishment and invited
     * co-organisers. Outsiders get a 404, not a 403, so conference ids from
     * other establishments cannot be probed.
     */
    public function update(User $user, Conference $conference): Response
    {
        return $conference->isManagedBy($user)
            ? Response::allow()
            : Response::denyAsNotFound();
    }

    /** Choosing the co-organisers stays with the establishment itself. */
    public function manageTeam(User $user, Conference $conference): Response
    {
        return $conference->establishment->hasMember($user)
            ? Response::allow()
            : Response::denyAsNotFound();
    }
}
