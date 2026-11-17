<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\CommitteeType;
use App\Models\CommitteeMember;
use App\Models\Conference;
use App\Support\Admin\EditorData;
use App\Support\Admin\ListSync;
use App\Support\Admin\TranslatableRules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Response;

/**
 * The three committees of the brief. A committee without members is
 * removed, so it does not show up empty on the public site.
 */
class CommitteesController extends EditorController
{
    public function edit(Conference $conference): Response
    {
        $committees = $conference->committees()->with('members')->get()
            ->keyBy(fn ($committee) => $committee->type->value);

        return $this->page($conference, 'committees', [
            'committees' => collect(CommitteeType::cases())->mapWithKeys(fn (CommitteeType $type) => [
                $type->value => ($committees->get($type->value)?->members ?? collect())
                    ->map(fn (CommitteeMember $member) => [
                        'id' => $member->id,
                        'name' => $member->name,
                        'affiliation' => $member->affiliation,
                        'country' => $member->country,
                        'role' => EditorData::translations($member, 'role'),
                    ])->values(),
            ]),
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $rules = ['committees' => ['required', 'array']];

        foreach (CommitteeType::cases() as $type) {
            $path = "committees.{$type->value}";
            $rules[$path] = ['present', 'array', 'max:200'];
            $rules["{$path}.*.id"] = ['nullable', 'integer'];
            $rules["{$path}.*.name"] = ['required', 'string', 'max:120'];
            $rules["{$path}.*.affiliation"] = ['nullable', 'string', 'max:160'];
            $rules["{$path}.*.country"] = ['nullable', 'string', 'max:80'];
            $rules += TranslatableRules::make("{$path}.*.role", null, 60);
        }

        $data = $request->validate($rules);

        DB::transaction(function () use ($conference, $data) {
            foreach (CommitteeType::cases() as $position => $type) {
                $members = $data['committees'][$type->value] ?? [];
                $committee = $conference->committees()->where('type', $type)->first();

                if ($members === []) {
                    $committee?->delete();

                    continue;
                }

                $committee ??= $conference->committees()->create(['type' => $type, 'position' => $position]);

                ListSync::sync($committee->members(), $members, fn (array $member, int $index) => [
                    'name' => $member['name'],
                    'affiliation' => $member['affiliation'] ?? null,
                    'country' => $member['country'] ?? null,
                    'role' => $member['role'] ?? null,
                    'position' => $index,
                ]);
            }
        });

        return $this->saved($conference, 'committees');
    }
}
