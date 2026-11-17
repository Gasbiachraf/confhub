<?php

namespace App\Support\Admin;

/**
 * Validation rules for a Translatable attribute submitted as a map of
 * locale => text. Works with wildcard paths such as "topics.*.name".
 */
class TranslatableRules
{
    /**
     * @param  string|null  $requiredLocale  Locale that must be filled in, or null when the field is optional.
     * @return array<string, list<string>>
     */
    public static function make(string $field, ?string $requiredLocale, int $max = 255): array
    {
        $locales = implode(',', config('tenancy.locales'));

        // When required, the error belongs to the main-language field, not to
        // the whole group, so the group itself only has to be present.
        $rules = [
            $field => [$requiredLocale ? 'present' : 'nullable', 'array:'.$locales],
            $field.'.*' => ['nullable', 'string', 'max:'.$max],
        ];

        if ($requiredLocale) {
            $rules[$field.'.'.$requiredLocale] = ['required', 'string', 'max:'.$max];
        }

        return $rules;
    }
}
