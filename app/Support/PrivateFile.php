<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Serves files of the private disk. Callers check who may read them first. */
class PrivateFile
{
    /** Only these open in the browser; anything else is always downloaded. */
    private const INLINE = [
        'pdf' => 'application/pdf',
        'png' => 'image/png',
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
    ];

    /** A failed write is an error, never a paper saved without its file. */
    public static function store(UploadedFile $file, string $directory): string
    {
        $path = $file->store($directory, 'local');

        if ($path === false) {
            throw new RuntimeException("A file could not be written to {$directory}.");
        }

        return $path;
    }

    public static function show(?string $path, string $name): StreamedResponse
    {
        abort_if($path === null || ! Storage::disk('local')->exists($path), 404);

        $type = self::INLINE[strtolower(pathinfo($path, PATHINFO_EXTENSION))] ?? null;

        if ($type === null) {
            return self::download($path, $name);
        }

        return Storage::disk('local')->response($path, $name, [
            'Content-Type' => $type,
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public static function download(?string $path, string $name): StreamedResponse
    {
        abort_if($path === null || ! Storage::disk('local')->exists($path), 404);

        return Storage::disk('local')->download($path, $name, ['X-Content-Type-Options' => 'nosniff']);
    }
}
