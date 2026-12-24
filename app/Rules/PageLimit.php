<?php

namespace App\Rules;

use App\Models\Conference;
use App\Support\Pdf\PdfPages;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;

/**
 * The conference's page limits. A PDF whose pages cannot be counted is let
 * through: the organisers see it as "unknown" rather than the author being
 * blocked by a file that opens fine.
 */
class PageLimit implements ValidationRule
{
    public function __construct(private Conference $conference) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        ['min_pages' => $min, 'max_pages' => $max] = $this->conference->only(['min_pages', 'max_pages']);

        if (! $value instanceof UploadedFile || ($min === null && $max === null)) {
            return;
        }

        $pages = PdfPages::count($value->getRealPath());

        if ($pages === null) {
            return;
        }

        if ($max !== null && $pages > $max) {
            $fail(__('submissions.rules.too_many_pages', ['count' => $pages, 'max' => $max]));
        } elseif ($min !== null && $pages < $min) {
            $fail(__('submissions.rules.too_few_pages', ['count' => $pages, 'min' => $min]));
        }
    }
}
