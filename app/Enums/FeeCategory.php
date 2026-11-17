<?php

namespace App\Enums;

enum FeeCategory: string
{
    case Student = 'student';
    case Researcher = 'researcher';
    case Industrial = 'industrial';
}
