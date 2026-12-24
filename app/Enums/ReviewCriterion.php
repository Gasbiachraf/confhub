<?php

namespace App\Enums;

/** What reviewers score from 1 to 5; the overall score is their average. */
enum ReviewCriterion: string
{
    case Originality = 'originality';
    case Quality = 'quality';
    case Clarity = 'clarity';
    case Significance = 'significance';
}
