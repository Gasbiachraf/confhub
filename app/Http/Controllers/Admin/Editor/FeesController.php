<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\FeeCategory;
use App\Models\Conference;
use App\Support\Admin\EditorData;
use App\Support\Admin\TranslatableRules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Response;

/**
 * One optional fee per category (student, researcher, industry). A category
 * without an amount is not offered.
 */
class FeesController extends EditorController
{
    public const CURRENCIES = ['MAD', 'EUR', 'USD'];

    public function edit(Conference $conference): Response
    {
        $fees = $conference->fees->keyBy(fn ($fee) => $fee->category->value);

        return $this->page($conference, 'fees', [
            'currency' => $conference->currency,
            'currencies' => self::CURRENCIES,
            'fees' => collect(FeeCategory::cases())->mapWithKeys(fn (FeeCategory $category) => [
                $category->value => [
                    'amount' => $fees->get($category->value)?->amount,
                    'description' => $fees->has($category->value)
                        ? EditorData::translations($fees->get($category->value), 'description')
                        : (object) [],
                ],
            ]),
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $rules = [
            'currency' => ['required', Rule::in(self::CURRENCIES)],
            'fees' => ['required', 'array'],
        ];

        foreach (FeeCategory::cases() as $category) {
            $rules["fees.{$category->value}.amount"] = ['nullable', 'integer', 'min:0', 'max:1000000'];
            $rules += TranslatableRules::make("fees.{$category->value}.description", null, 300);
        }

        $data = $request->validate($rules);

        DB::transaction(function () use ($conference, $data) {
            $conference->update(['currency' => $data['currency']]);

            foreach (FeeCategory::cases() as $position => $category) {
                $fee = $data['fees'][$category->value] ?? [];

                if (($fee['amount'] ?? null) === null) {
                    $conference->fees()->where('category', $category)->delete();

                    continue;
                }

                $conference->fees()->updateOrCreate(['category' => $category], [
                    'amount' => (int) $fee['amount'],
                    'description' => $fee['description'] ?? null,
                    'position' => $position,
                ]);
            }
        });

        return $this->saved($conference, 'fees');
    }
}
