<?php

namespace App\Enums;

enum CommitteeType: string
{
    case Organisation = 'organisation';
    case Scientific = 'scientific';
    case Programme = 'programme';
}
