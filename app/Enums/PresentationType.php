<?php

namespace App\Enums;

/** How the author would like to present; the organisers have the last word. */
enum PresentationType: string
{
    case Oral = 'oral';
    case Poster = 'poster';
    case Online = 'online';

    public function label(): string
    {
        return match ($this) {
            self::Oral => 'Oral',
            self::Poster => 'Poster',
            self::Online => 'En ligne',
        };
    }
}
