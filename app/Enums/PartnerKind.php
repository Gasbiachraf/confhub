<?php

namespace App\Enums;

enum PartnerKind: string
{
    case Organiser = 'organiser';
    case Collaborator = 'collaborator';
    case Technical = 'technical';
    case Sponsor = 'sponsor';
}
