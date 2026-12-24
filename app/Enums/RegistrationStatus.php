<?php

namespace App\Enums;

enum RegistrationStatus: string
{
    case Pending = 'pending';
    case Confirmed = 'confirmed';
    case Declined = 'declined';
    case Cancelled = 'cancelled';

    /** Holds a place: a second registration for the same thing is refused. */
    public function isActive(): bool
    {
        return $this === self::Pending || $this === self::Confirmed;
    }

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'À vérifier',
            self::Confirmed => 'Confirmée',
            self::Declined => 'Refusée',
            self::Cancelled => 'Annulée',
        };
    }
}
