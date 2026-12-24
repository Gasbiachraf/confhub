<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Models\Conference;
use App\Models\Monument;
use App\Models\Partner;
use App\Models\Speaker;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\File;
use RuntimeException;

/**
 * Photos of the public site: the conference cover, monuments, speakers and
 * partner logos. They
 * are public files, uploaded one at a time, apart from the text forms.
 */
class ImagesController extends EditorController
{
    public function storeCover(Request $request, Conference $conference): RedirectResponse
    {
        $path = $this->store($request, "conferences/{$conference->id}", minWidth: 1200);

        $this->replace($conference->cover_image_path);
        $conference->update(['cover_image_path' => $path]);

        return $this->saved($conference, 'general');
    }

    public function destroyCover(Conference $conference): RedirectResponse
    {
        $this->replace($conference->cover_image_path);
        $conference->update(['cover_image_path' => null]);

        return $this->saved($conference, 'general');
    }

    public function storeMonument(Request $request, Conference $conference, Monument $monument): RedirectResponse
    {
        $path = $this->store($request, "conferences/{$conference->id}/monuments", minWidth: 600);

        $this->replace($monument->image_path);
        $monument->update(['image_path' => $path]);

        return $this->saved($conference, 'city');
    }

    public function destroyMonument(Conference $conference, Monument $monument): RedirectResponse
    {
        $this->replace($monument->image_path);
        $monument->update(['image_path' => null]);

        return $this->saved($conference, 'city');
    }

    public function storeSpeaker(Request $request, Conference $conference, Speaker $speaker): RedirectResponse
    {
        return $this->storeHighlight($request, $conference, $speaker, 'speakers', 300);
    }

    public function destroySpeaker(Conference $conference, Speaker $speaker): RedirectResponse
    {
        return $this->destroyHighlight($conference, $speaker);
    }

    public function storePartner(Request $request, Conference $conference, Partner $partner): RedirectResponse
    {
        return $this->storeHighlight($request, $conference, $partner, 'partners', 120);
    }

    public function destroyPartner(Conference $conference, Partner $partner): RedirectResponse
    {
        return $this->destroyHighlight($conference, $partner);
    }

    private function storeHighlight(Request $request, Conference $conference, Speaker|Partner $model, string $folder, int $minWidth): RedirectResponse
    {
        $path = $this->store($request, "conferences/{$conference->id}/{$folder}", $minWidth);
        $this->replace($model->image_path);
        $model->update(['image_path' => $path]);

        return $this->saved($conference, 'highlights');
    }

    private function destroyHighlight(Conference $conference, Speaker|Partner $model): RedirectResponse
    {
        $this->replace($model->image_path);
        $model->update(['image_path' => null]);

        return $this->saved($conference, 'highlights');
    }

    private function store(Request $request, string $directory, int $minWidth): string
    {
        $request->validate([
            'image' => [
                'required',
                File::image()->types(['jpg', 'jpeg', 'png', 'webp'])->max(5 * 1024)
                    ->dimensions(Rule::dimensions()->minWidth($minWidth)),
            ],
        ], [
            'image.dimensions' => "L’image doit faire au moins {$minWidth} pixels de large.",
            'image.max' => 'L’image ne doit pas dépasser 5 Mo.',
            'image.image' => 'Choisissez une image JPEG, PNG ou WebP.',
            'image.mimes' => 'Choisissez une image JPEG, PNG ou WebP.',
        ]);

        $path = $request->file('image')->store($directory, 'public');

        if ($path === false) {
            throw new RuntimeException('The image could not be written to the public disk.');
        }

        return $path;
    }

    /** Deletes the previous file, if it is one of ours. */
    private function replace(?string $path): void
    {
        if ($path && ! str_starts_with($path, 'http')) {
            Storage::disk('public')->delete($path);
        }
    }
}
