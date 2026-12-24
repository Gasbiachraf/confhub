<?php

namespace App\Http\Controllers\Admin\Editor;

use App\Enums\FeeCategory;
use App\Models\Conference;
use App\Support\Admin\EditorData;
use App\Support\Admin\TranslatableRules;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Response;

/**
 * One optional fee per category, with its late and second-currency prices,
 * and the rules of registration. A category without a main price is not
 * offered.
 */
class FeesController extends EditorController
{
    public const CURRENCIES = ['MAD', 'EUR', 'USD'];

    /** Conference columns edited here besides the main currency. */
    private const SETTINGS = [
        'second_currency', 'early_until', 'member_organisation', 'member_discount', 'offers_online',
        'in_person_extra', 'second_in_person_extra', 'registration_open', 'registration_closes_on', 'registration_note',
    ];

    public function edit(Conference $conference): Response
    {
        $fees = $conference->fees->keyBy(fn ($fee) => $fee->category->value);

        return $this->page($conference, 'fees', [
            'currency' => $conference->currency,
            'currencies' => self::CURRENCIES,
            'fees' => collect(FeeCategory::cases())->mapWithKeys(fn (FeeCategory $category) => [
                $category->value => [
                    'amount' => $fees->get($category->value)?->amount,
                    'late_amount' => $fees->get($category->value)?->late_amount,
                    'second_amount' => $fees->get($category->value)?->second_amount,
                    'second_late_amount' => $fees->get($category->value)?->second_late_amount,
                    'description' => $fees->has($category->value)
                        ? EditorData::translations($fees->get($category->value), 'description')
                        : (object) [],
                ],
            ]),
            'settings' => [
                'second_currency' => $conference->second_currency,
                'early_until' => $conference->early_until?->toDateString(),
                'member_organisation' => $conference->member_organisation,
                'member_discount' => $conference->member_discount,
                'offers_online' => $conference->offers_online,
                'in_person_extra' => $conference->in_person_extra,
                'second_in_person_extra' => $conference->second_in_person_extra,
                'registration_open' => $conference->registration_open,
                'registration_closes_on' => $conference->registration_closes_on?->toDateString(),
                'registration_note' => EditorData::translations($conference, 'registration_note'),
            ],
        ]);
    }

    public function update(Request $request, Conference $conference): RedirectResponse
    {
        $amount = ['nullable', 'integer', 'min:0', 'max:1000000'];
        $rules = [
            'currency' => ['required', Rule::in(self::CURRENCIES)],
            'second_currency' => ['nullable', Rule::in(self::CURRENCIES), 'different:currency'],
            'early_until' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:'.$conference->ends_on->toDateString()],
            'member_organisation' => ['nullable', 'string', 'max:120', 'required_with:member_discount'],
            'member_discount' => ['nullable', 'integer', 'between:1,100', 'required_with:member_organisation'],
            'offers_online' => ['sometimes', 'boolean'],
            'in_person_extra' => $amount,
            'second_in_person_extra' => $amount,
            'registration_open' => ['sometimes', 'boolean'],
            'registration_closes_on' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:'.$conference->ends_on->toDateString()],
            ...TranslatableRules::make('registration_note', null, 2000),
            'fees' => ['required', 'array'],
        ];

        foreach (FeeCategory::cases() as $category) {
            $path = "fees.{$category->value}";
            $rules["{$path}.amount"] = $amount;
            $rules["{$path}.late_amount"] = $amount;
            $rules["{$path}.second_amount"] = $amount;
            $rules["{$path}.second_late_amount"] = $amount;
            $rules += TranslatableRules::make("{$path}.description", null, 300);
        }

        $data = $request->validate($rules, [
            'second_currency.different' => 'Choisissez une autre devise que la principale.',
            'early_until.before_or_equal' => 'Le tarif réduit doit finir avant la fin de la conférence.',
            'registration_closes_on.before_or_equal' => 'Les inscriptions doivent fermer avant la fin de la conférence.',
            'member_organisation.required_with' => 'Indiquez l’organisation concernée par la réduction.',
            'member_discount.required_with' => 'Indiquez la réduction en pourcentage.',
        ]);

        DB::transaction(function () use ($conference, $data) {
            $conference->update(['currency' => $data['currency'], ...Arr::only($data, self::SETTINGS)]);

            foreach (FeeCategory::cases() as $position => $category) {
                $fee = $data['fees'][$category->value] ?? [];

                if (($fee['amount'] ?? null) === null) {
                    $conference->fees()->where('category', $category)->delete();

                    continue;
                }

                $conference->fees()->updateOrCreate(['category' => $category], [
                    'amount' => (int) $fee['amount'],
                    'late_amount' => $fee['late_amount'] ?? null,
                    'second_amount' => $fee['second_amount'] ?? null,
                    'second_late_amount' => $fee['second_late_amount'] ?? null,
                    'description' => $fee['description'] ?? null,
                    'position' => $position,
                ]);
            }
        });

        return $this->saved($conference, 'fees');
    }
}
