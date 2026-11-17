<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Http\Controllers\Controller;
use App\Models\Conference;
use App\Support\Admin\EditorData;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Base for the section editors. Routes already check the "update" policy,
 * and every query goes through the bound conference's relations.
 */
abstract class EditorController extends Controller
{
    /** @param array<string, mixed> $props */
    protected function page(Conference $conference, string $section, array $props = []): Response
    {
        return Inertia::render('admin/editor/'.$section, [
            'editor' => EditorData::summary($conference),
            ...$props,
        ]);
    }

    protected function saved(Conference $conference, string $section): RedirectResponse
    {
        // Record the edit on the conference itself, for "last modified".
        $conference->touch();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Modifications enregistrées.']);

        return to_route("admin.conferences.{$section}.edit", $conference);
    }
}
