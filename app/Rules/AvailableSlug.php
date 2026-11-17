<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * A tenant slug must be URL-safe and must not shadow an application route,
 * because /{establishment}/{conference} shares the path namespace with them.
 */
class AvailableSlug implements ValidationRule
{
    public const PATTERN = '[a-z0-9]+(?:-[a-z0-9]+)*';

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value) || ! preg_match('/^'.self::PATTERN.'$/', $value)) {
            $fail('Use lowercase letters, digits and single hyphens only.');

            return;
        }

        if (in_array($value, config('tenancy.reserved_slugs'), true)) {
            $fail('This address is reserved. Choose another one.');
        }
    }
}
