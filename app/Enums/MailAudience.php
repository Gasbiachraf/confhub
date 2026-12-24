<?php

namespace App\Enums;

/** Who a bulk email goes to. Author audiences send one email per paper. */
enum MailAudience: string
{
    case AllAuthors = 'all_authors';
    case AcceptedAuthors = 'accepted_authors';
    case MissingFinal = 'missing_final';
    case Unregistered = 'unregistered';
    case RevisionAuthors = 'revision_authors';
    case RejectedAuthors = 'rejected_authors';
    case Reviewers = 'reviewers';
    case PendingReviewers = 'pending_reviewers';
    case Registered = 'registered';
    case PendingRegistrations = 'pending_registrations';

    public function label(): string
    {
        return match ($this) {
            self::AllAuthors => 'Tous les auteurs',
            self::AcceptedAuthors => 'Auteurs des articles acceptés',
            self::MissingFinal => 'Acceptés sans version finale',
            self::Unregistered => 'Acceptés sans inscription',
            self::RevisionAuthors => 'Auteurs qui doivent réviser',
            self::RejectedAuthors => 'Auteurs des articles refusés',
            self::Reviewers => 'Tout le comité de lecture',
            self::PendingReviewers => 'Évaluateurs avec un article à rendre',
            self::Registered => 'Participants confirmés',
            self::PendingRegistrations => 'Inscriptions à vérifier',
        };
    }
}
