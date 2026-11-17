<?php

namespace App\Policies;

use App\Models\Conference;
use App\Models\User;

class ConferencePolicy
{
    /** See a conference site before it is published. */
    public function preview(User $user, Conference $conference): bool
    {
        return $conference->establishment->hasMember($user);
    }
}
