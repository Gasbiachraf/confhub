<?php

namespace App\Models\Concerns;

use Illuminate\Support\Facades\Storage;

/** Deletes the model's "image_path" file from the public disk with the model. */
trait OwnsPublicImage
{
    protected static function bootOwnsPublicImage(): void
    {
        static::deleted(function (self $model) {
            $path = $model->getAttribute('image_path');

            if (is_string($path) && $path !== '' && ! str_starts_with($path, 'http')) {
                Storage::disk('public')->delete($path);
            }
        });
    }
}
