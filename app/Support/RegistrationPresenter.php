<?php

namespace App\Support;

use App\Models\Registration;

/** Props for registrations, one method per audience. */
class RegistrationPresenter
{
    /** @return array<string, mixed> */
    public static function forParticipant(Registration $registration): array
    {
        return [
            'id' => $registration->id,
            'number' => $registration->number,
            'name' => $registration->name,
            'category' => $registration->category->value,
            'attendance' => $registration->attendance->value,
            'member' => $registration->member,
            'paper' => $registration->submission?->title,
            'currency' => $registration->currency,
            'baseAmount' => $registration->base_amount,
            'discountAmount' => $registration->discount_amount,
            'extraAmount' => $registration->extra_amount,
            'totalAmount' => $registration->total_amount,
            'status' => $registration->status->value,
            'message' => $registration->message,
            'createdAt' => $registration->created_at?->toIso8601String(),
        ];
    }

    /** @return array<string, mixed> */
    public static function forAdmin(Registration $registration): array
    {
        $proof = fn (string $kind, ?string $path) => $path ? route('registrations.file', [$registration, $kind]) : null;

        return [
            ...self::forParticipant($registration),
            'email' => $registration->user->email,
            'affiliation' => $registration->affiliation,
            'country' => $registration->country,
            'paper' => $registration->submission?->only(['id', 'number', 'title']),
            'studentProofUrl' => $proof('student', $registration->student_proof_path),
            'memberProofUrl' => $proof('member', $registration->member_proof_path),
            'attended' => $registration->attended_at !== null,
        ];
    }
}
