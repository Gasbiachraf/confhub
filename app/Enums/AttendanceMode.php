<?php

namespace App\Enums;

enum AttendanceMode: string
{
    case InPerson = 'in_person';
    case Online = 'online';

    public function label(): string
    {
        return match ($this) {
            self::InPerson => 'Sur place',
            self::Online => 'En ligne',
        };
    }
}
