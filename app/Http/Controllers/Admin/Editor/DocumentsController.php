<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Models\Conference;
use App\Support\PrivateFile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Files organisers provide: the paper template and copyright form authors
 * download, and the signature printed on certificates (never public).
 */
class DocumentsController extends EditorController
{
    /** document => [columns prefix, accepted extensions, page it belongs to] */
    private const DOCUMENTS = [
        'template' => ['template', ['docx', 'doc', 'zip', 'pdf', 'tex'], 'rules'],
        'copyright' => ['copyright_form', ['pdf', 'docx', 'doc'], 'rules'],
        'signature' => ['signature', ['png', 'jpg', 'jpeg'], 'certificates'],
    ];

    public function store(Request $request, Conference $conference, string $document): RedirectResponse
    {
        [$prefix, $extensions, $section] = self::DOCUMENTS[$document];

        $request->validate([
            'file' => [
                'required', 'file', 'max:10240', 'extensions:'.implode(',', $extensions),
                ...($document === 'signature' ? ['image'] : []),
            ],
        ], [
            'file.extensions' => 'Formats acceptés : '.implode(', ', $extensions).'.',
            'file.max' => 'Le fichier ne doit pas dépasser 10 Mo.',
        ]);

        $file = $request->file('file');
        $previous = $conference->getAttribute($prefix.'_path');
        // The extension was checked above; Laravel would guess "bin" for .tex.
        $path = $file->storeAs(
            "conferences/{$conference->id}/documents",
            Str::random(40).'.'.strtolower($file->getClientOriginalExtension()),
            'local',
        );

        $conference->update([
            $prefix.'_path' => $path,
            ...($document === 'signature' ? [] : [$prefix.'_name' => Str::limit($file->getClientOriginalName(), 240, '')]),
        ]);

        if ($previous) {
            Storage::disk('local')->delete($previous);
        }

        return $this->saved($conference, $section);
    }

    public function destroy(Conference $conference, string $document): RedirectResponse
    {
        [$prefix, , $section] = self::DOCUMENTS[$document];

        if ($path = $conference->getAttribute($prefix.'_path')) {
            Storage::disk('local')->delete($path);
        }

        $conference->update([
            $prefix.'_path' => null,
            ...($document === 'signature' ? [] : [$prefix.'_name' => null]),
        ]);

        return $this->saved($conference, $section);
    }

    public function show(Conference $conference, string $document): StreamedResponse
    {
        [$prefix] = self::DOCUMENTS[$document];

        return PrivateFile::show(
            $conference->getAttribute($prefix.'_path'),
            $conference->getAttribute($prefix.'_name') ?? $document,
        );
    }
}
