<?php

namespace App\Casts;

use Illuminate\Contracts\Database\Eloquent\CastsAttributes;
use Illuminate\Database\Eloquent\Model;

/**
 * Stores a text attribute as a JSON map of locale => string.
 *
 * Reading returns the whole map; use HasTranslations::translate() to pick one
 * locale. Writing accepts a map, or a plain string for the current locale.
 *
 * @implements CastsAttributes<array<string, string>, array<string, string|null>|string|null>
 */
class Translatable implements CastsAttributes
{
    /**
     * @return array<string, string>
     */
    public function get(Model $model, string $key, mixed $value, array $attributes): array
    {
        if ($value === null) {
            return [];
        }

        return json_decode($value, true, flags: JSON_THROW_ON_ERROR) ?: [];
    }

    public function set(Model $model, string $key, mixed $value, array $attributes): ?string
    {
        if ($value === null) {
            return null;
        }

        if (is_string($value)) {
            $value = [app()->getLocale() => $value];
        }

        $value = array_filter(
            array_map(fn ($text) => is_string($text) ? trim($text) : $text, $value),
            fn ($text) => is_string($text) && $text !== '',
        );

        return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    }
}
