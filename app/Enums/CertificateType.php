<?php

namespace App\Enums;

enum CertificateType: string
{
    case Author = 'author';
    case Reviewer = 'reviewer';
    case Participant = 'participant';
}
