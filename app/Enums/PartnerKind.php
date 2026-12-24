<?php

namespace App\Enums;

enum PartnerKind: string
{
    case Organiser = 'organiser';
    case Technical = 'technical';
    case Sponsor = 'sponsor';
}
