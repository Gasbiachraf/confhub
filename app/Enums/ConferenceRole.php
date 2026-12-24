<?php

namespace App\Enums;

/** A role on one conference, as opposed to on the whole establishment. */
enum ConferenceRole: string
{
    case Reviewer = 'reviewer';
    /** Manages this conference like a member of the establishment, except its team. */
    case Organiser = 'organiser';
}
