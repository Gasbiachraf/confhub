<?php

namespace App\Support\Admin;

/**
 * The call-for-papers milestones must happen in order: submission, then
 * notification, then final version, then the event itself.
 */
class DateRules
{
    /** @return array<string, list<string>> */
    public static function rules(): array
    {
        return [
            // Optional: register the abstract first, send the PDF later.
            'abstract_deadline' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:submission_deadline'],
            'submission_deadline' => ['required', 'date_format:Y-m-d'],
            'notification_date' => ['required', 'date_format:Y-m-d', 'after:submission_deadline'],
            'final_version_deadline' => ['required', 'date_format:Y-m-d', 'after:notification_date'],
            'starts_on' => ['required', 'date_format:Y-m-d', 'after_or_equal:final_version_deadline'],
            'ends_on' => ['required', 'date_format:Y-m-d', 'after_or_equal:starts_on'],
        ];
    }

    /** @return array<string, string> */
    public static function messages(): array
    {
        return [
            'abstract_deadline.before_or_equal' => 'Les résumés doivent être attendus avant les articles complets.',
            'notification_date.after' => 'La notification doit venir après la date limite de soumission.',
            'final_version_deadline.after' => 'Le dépôt de la version finale doit venir après la notification.',
            'starts_on.after_or_equal' => 'La conférence doit commencer après le dépôt de la version finale.',
            'ends_on.after_or_equal' => 'La conférence doit finir le jour du début ou après.',
        ];
    }
}
