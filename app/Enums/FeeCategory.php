<?php

namespace App\Enums;

enum FeeCategory: string
{
    case Student = 'student';
    case Researcher = 'researcher';
    case Industrial = 'industrial';
    case International = 'international';

    public function label(): string
    {
        return match ($this) {
            self::Student => 'Étudiant',
            self::Researcher => 'Chercheur',
            self::Industrial => 'Industriel',
            self::International => 'International',
        };
    }
}
