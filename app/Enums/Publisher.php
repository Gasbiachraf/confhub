<?php

namespace App\Enums;

enum Publisher: string
{
    case Ieee = 'ieee';
    case Springer = 'springer';
    case Acm = 'acm';
    case Elsevier = 'elsevier';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::Ieee => 'IEEE',
            self::Springer => 'Springer',
            self::Acm => 'ACM',
            self::Elsevier => 'Elsevier',
            self::Other => 'Autre',
        };
    }
}
