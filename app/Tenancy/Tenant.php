<?php

namespace App\Tenancy;

use App\Models\Conference;
use LogicException;

/**
 * Holds the conference resolved from the URL for the current request.
 *
 * Tenant-scoped controllers inject this and query through conference()
 * relations, never through the models directly, so rows from another
 * conference cannot be reached by accident.
 */
class Tenant
{
    private ?Conference $conference = null;

    public function set(Conference $conference): void
    {
        $this->conference = $conference;
    }

    public function resolved(): bool
    {
        return $this->conference !== null;
    }

    public function conference(): Conference
    {
        return $this->conference
            ?? throw new LogicException('No conference resolved for this request.');
    }
}
