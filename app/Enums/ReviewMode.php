<?php

namespace App\Enums;

/**
 * Who sees whose name. Authors never see reviewers in either mode; in
 * double blind, reviewers do not see authors either.
 */
enum ReviewMode: string
{
    case SingleBlind = 'single_blind';
    case DoubleBlind = 'double_blind';
}
