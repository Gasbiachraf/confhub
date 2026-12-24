<?php

namespace App\Enums;

/**
 * A minor revision goes back to the organisers; a major one goes back to
 * the same reviewers for another round.
 */
enum RevisionKind: string
{
    case Minor = 'minor';
    case Major = 'major';
}
