<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\ConferenceStatus;
use App\Models\Conference;
use App\Support\Admin\PublicationChecklist;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class PublicationController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        return $this->page($conference, 'publication', [
            'publicUrl' => url($conference->path()),
        ]);
    }

    public function store(Conference $conference): RedirectResponse
    {
        if (! PublicationChecklist::canPublish(PublicationChecklist::for($conference))) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Complétez les éléments obligatoires avant de publier.']);

            return to_route('admin.conferences.publication.edit', $conference);
        }

        $conference->update(['status' => ConferenceStatus::Published]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Conférence publiée. Le site est visible par tous.']);

        return to_route('admin.conferences.publication.edit', $conference);
    }

    public function destroy(Conference $conference): RedirectResponse
    {
        $conference->update(['status' => ConferenceStatus::Draft]);
        Inertia::flash('toast', ['type' => 'success', 'message' => 'Conférence dépubliée. Seule votre équipe voit le site.']);

        return to_route('admin.conferences.publication.edit', $conference);
    }
}
