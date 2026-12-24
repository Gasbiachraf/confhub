<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Models\Conference;
use App\Support\Admin\DateRules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Inertia\Response;

class DatesController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        return $this->page($conference, 'dates', [
            'dates' => [
                'abstract_deadline' => $conference->abstract_deadline?->toDateString(),
                'submission_deadline' => $conference->submission_deadline->toDateString(),
                'notification_date' => $conference->notification_date->toDateString(),
                'final_version_deadline' => $conference->final_version_deadline->toDateString(),
                'starts_on' => $conference->starts_on->toDateString(),
                'ends_on' => $conference->ends_on->toDateString(),
            ],
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $validator = Validator::make($request->all(), DateRules::rules(), DateRules::messages());

        // Moving the conference must not leave programme sessions outside it.
        $validator->after(function ($validator) use ($request, $conference) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $outside = $conference->sessions()
                ->where(fn ($query) => $query
                    ->whereDate('day', '<', $request->input('starts_on'))
                    ->orWhereDate('day', '>', $request->input('ends_on')))
                ->count();

            if ($outside > 0) {
                $validator->errors()->add('starts_on', trans_choice(
                    '{1} Une session du programme tombe en dehors de ces dates. Déplacez-la d\'abord dans le programme.|[2,*] :count sessions du programme tombent en dehors de ces dates. Déplacez-les d\'abord dans le programme.',
                    $outside,
                ));
            }
        });

        $conference->update($validator->validate());

        return $this->saved($conference, 'dates');
    }
}
