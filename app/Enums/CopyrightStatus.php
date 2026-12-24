<?php

namespace App\Enums;

enum CopyrightStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Returned = 'returned';
}
