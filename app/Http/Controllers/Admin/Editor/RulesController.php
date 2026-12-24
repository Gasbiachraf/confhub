<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\Publisher;
use App\Models\Conference;
use App\Support\Admin\EditorData;
use App\Support\Admin\TranslatableRules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Response;

/** What a paper must respect: length, template, instructions, copyright. */
class RulesController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        return $this->page($conference, 'rules', [
            'rules' => [
                'min_pages' => $conference->min_pages,
                'max_pages' => $conference->max_pages,
                'guidelines' => EditorData::translations($conference, 'guidelines'),
                'copyright_required' => $conference->copyright_required,
                'copyright_publisher' => $conference->copyright_publisher?->value,
                'copyright_title' => $conference->copyright_title,
                'copyright_record' => $conference->copyright_record,
            ],
            'publishers' => collect(Publisher::cases())->map(fn (Publisher $publisher) => [
                'value' => $publisher->value,
                'label' => $publisher->label(),
            ]),
            'files' => [
                'template' => $conference->template_name,
                'copyright' => $conference->copyright_form_name,
            ],
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $conference->update($request->validate([
            'min_pages' => ['nullable', 'integer', 'between:1,200'],
            'max_pages' => ['nullable', 'integer', 'between:1,200', ...($request->filled('min_pages') ? ['gte:min_pages'] : [])],
            ...TranslatableRules::make('guidelines', null, 5000),
            'copyright_required' => ['required', 'boolean'],
            'copyright_publisher' => ['nullable', 'required_if_accepted:copyright_required', Rule::enum(Publisher::class)],
            'copyright_title' => ['nullable', 'string', 'max:250'],
            'copyright_record' => ['nullable', 'string', 'max:20', 'regex:/^[A-Za-z0-9-]+$/'],
        ], [
            'max_pages.gte' => 'Le maximum doit être supérieur au minimum.',
            'copyright_publisher.required_if_accepted' => 'Choisissez l’éditeur.',
        ]));

        return $this->saved($conference, 'rules');
    }
}
