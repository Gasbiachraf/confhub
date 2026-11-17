<?php

namespace App\Models\Concerns;

trait HasTranslations
{
    /**
     * Pick one locale from a Translatable attribute.
     *
     * Falls back to the application's fallback locale (the tenant resolver
     * sets it to the conference's default locale), then to any available text.
     */
    public function translate(string $attribute, ?string $locale = null): ?string
    {
        /** @var array<string, string> $values */
        $values = $this->getAttribute($attribute) ?? [];

        return $values[$locale ?? app()->getLocale()]
            ?? $values[config('app.fallback_locale')]
            ?? (array_values($values)[0] ?? null);
    }
}
