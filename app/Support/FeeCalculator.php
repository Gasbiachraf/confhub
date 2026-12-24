<?php

namespace App\Support;

use App\Enums\AttendanceMode;
use App\Models\Conference;
use App\Models\Fee;

/**
 * What a participant owes. The early or late price of their category, minus
 * the partner organisation's discount, plus the supplement for coming in
 * person. The discount applies to the price, not to the supplement.
 */
class FeeCalculator
{
    public static function isLate(Conference $conference): bool
    {
        return $conference->early_until !== null && today()->gt($conference->early_until);
    }

    /** The category's price today in one of the conference's currencies, or null if it is not sold in it. */
    public static function price(Conference $conference, Fee $fee, string $currency): ?int
    {
        [$early, $late] = match ($currency) {
            $conference->currency => [$fee->amount, $fee->late_amount],
            $conference->second_currency => [$fee->second_amount, $fee->second_late_amount],
            default => [null, null],
        };

        return self::isLate($conference) ? ($late ?? $early) : $early;
    }

    /** The in-person supplement, which only makes sense when online is possible. */
    public static function inPersonExtra(Conference $conference, string $currency): int
    {
        if (! $conference->offers_online) {
            return 0;
        }

        return (int) ($currency === $conference->currency ? $conference->in_person_extra : $conference->second_in_person_extra);
    }

    /** @return array{currency: string, base_amount: int, discount_amount: int, extra_amount: int, total_amount: int}|null */
    public static function quote(Conference $conference, Fee $fee, AttendanceMode $attendance, bool $member, string $currency): ?array
    {
        $base = self::price($conference, $fee, $currency);

        if ($base === null) {
            return null;
        }

        $discount = $member ? (int) round($base * (int) $conference->member_discount / 100) : 0;
        $extra = $attendance === AttendanceMode::InPerson ? self::inPersonExtra($conference, $currency) : 0;

        return [
            'currency' => $currency,
            'base_amount' => $base,
            'discount_amount' => $discount,
            'extra_amount' => $extra,
            'total_amount' => $base - $discount + $extra,
        ];
    }
}
