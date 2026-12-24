import { Head, useForm } from '@inertiajs/react';
import FeesController from '@/actions/App/Http/Controllers/Admin/Editor/FeesController';
import CheckField from '@/components/admin/check-field';
import EditorForm from '@/components/admin/editor-form';
import { Field, selectClassName, TextField } from '@/components/admin/field';
import TranslatableField from '@/components/admin/translatable-field';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import type { EditorSummary, FormErrors, Translations } from '@/types/admin';
import type { FeeCategory } from '@/types/conference';

/** Amounts are strings while they are being typed. */
type Amount = number | string | null;
type AmountKey =
    | 'amount'
    | 'late_amount'
    | 'second_amount'
    | 'second_late_amount';
type FeeInput = Record<AmountKey, Amount> & { description: Translations };
type Settings = {
    second_currency: string | null;
    early_until: string | null;
    member_organisation: string | null;
    member_discount: Amount;
    offers_online: boolean;
    in_person_extra: Amount;
    second_in_person_extra: Amount;
    registration_open: boolean;
    registration_closes_on: string | null;
    registration_note: Translations;
};
type FeesData = Settings & {
    currency: string;
    fees: Record<FeeCategory, FeeInput>;
};

const categories: { key: FeeCategory; label: string; hint: string }[] = [
    {
        key: 'student',
        label: 'Étudiant',
        hint: 'Doctorants et étudiants en master. Une carte ou une attestation est demandée.',
    },
    {
        key: 'researcher',
        label: 'Chercheur',
        hint: 'Enseignants-chercheurs et chercheurs.',
    },
    {
        key: 'industrial',
        label: 'Industriel',
        hint: 'Participants venant d’une entreprise.',
    },
    {
        key: 'international',
        label: 'Participant étranger',
        hint: 'Participants venant d’un autre pays, si leur tarif est différent.',
    },
];

function AmountField({
    id,
    label,
    currency,
    value,
    error,
    onChange,
}: {
    id: string;
    label: string;
    currency: string;
    value: Amount;
    error?: string;
    onChange: (value: string) => void;
}) {
    return (
        <div className="grid content-start gap-1.5">
            <label htmlFor={id} className="text-sm font-medium">
                {label}
            </label>
            <div className="flex items-center gap-2">
                <Input
                    id={id}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    className="w-32 text-end tabular-nums"
                    value={value ?? ''}
                    aria-invalid={error ? true : undefined}
                    onChange={(event) => onChange(event.target.value)}
                />
                <span className="text-sm text-muted-foreground">
                    {currency}
                </span>
            </div>
            <InputError message={error} />
        </div>
    );
}

function FeesForm({
    editor,
    initial,
    currencies,
}: {
    editor: EditorSummary;
    initial: FeesData;
    currencies: string[];
}) {
    const form = useForm<FeesData>(initial);
    const errors = form.errors as FormErrors;
    const { data } = form;
    const second = data.second_currency || null;
    const hasLate = Boolean(data.early_until);

    const update = (category: FeeCategory, patch: Partial<FeeInput>) =>
        form.setData('fees', {
            ...data.fees,
            [category]: { ...data.fees[category], ...patch },
        });

    return (
        <EditorForm
            title="Frais et inscriptions"
            description="Un tarif par catégorie de participant. Laissez le montant vide pour une catégorie que vous ne proposez pas. Au moins un tarif est requis pour publier."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            // An emptied field arrives as "" and becomes null on the server
            // (ConvertEmptyStringsToNull), which means "not offered".
            onSubmit={() =>
                form.put(FeesController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            <fieldset className="grid gap-4">
                <legend className="mb-3 font-medium">
                    Devises et tarif réduit
                </legend>
                <div className="grid gap-4 sm:grid-cols-3">
                    <Field id="currency" label="Devise" error={errors.currency}>
                        <select
                            id="currency"
                            className={selectClassName}
                            value={data.currency}
                            onChange={(event) =>
                                form.setData('currency', event.target.value)
                            }
                        >
                            {currencies.map((currency) => (
                                <option key={currency} value={currency}>
                                    {currency}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field
                        id="second_currency"
                        label="Deuxième devise"
                        optional
                        hint="Pour les participants de l’étranger."
                        error={errors.second_currency}
                    >
                        <select
                            id="second_currency"
                            className={selectClassName}
                            value={data.second_currency ?? ''}
                            aria-invalid={
                                errors.second_currency ? true : undefined
                            }
                            onChange={(event) =>
                                form.setData(
                                    'second_currency',
                                    event.target.value,
                                )
                            }
                        >
                            <option value="">Aucune</option>
                            {currencies.map((currency) => (
                                <option
                                    key={currency}
                                    value={currency}
                                    disabled={currency === data.currency}
                                >
                                    {currency}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <TextField
                        id="early_until"
                        label="Tarif réduit jusqu’au"
                        type="date"
                        optional
                        hint="Le tarif normal s’applique dès le lendemain."
                        value={data.early_until ?? ''}
                        error={errors.early_until}
                        onChange={(event) =>
                            form.setData('early_until', event.target.value)
                        }
                    />
                </div>
            </fieldset>

            <div className="grid gap-3">
                {categories.map((category) => {
                    const fee = data.fees[category.key];
                    const offered = fee.amount !== null && fee.amount !== '';
                    const amount = (
                        key: AmountKey,
                        label: string,
                        currency: string,
                    ) => (
                        <AmountField
                            id={`${category.key}-${key}`}
                            label={label}
                            currency={currency}
                            value={fee[key]}
                            error={errors[`fees.${category.key}.${key}`]}
                            onChange={(value) =>
                                update(category.key, { [key]: value })
                            }
                        />
                    );

                    return (
                        <section
                            key={category.key}
                            aria-labelledby={`fee-${category.key}`}
                            className="grid gap-4 rounded-lg border bg-card p-4"
                        >
                            <div>
                                <h3
                                    id={`fee-${category.key}`}
                                    className="font-medium"
                                >
                                    {category.label}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                    {offered ? category.hint : 'Non proposé'}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-x-8 gap-y-4">
                                {amount(
                                    'amount',
                                    hasLate ? 'Tarif réduit' : 'Tarif',
                                    data.currency,
                                )}
                                {offered &&
                                    hasLate &&
                                    amount(
                                        'late_amount',
                                        'Tarif normal',
                                        data.currency,
                                    )}
                                {offered &&
                                    second &&
                                    amount(
                                        'second_amount',
                                        hasLate ? 'Tarif réduit' : 'Tarif',
                                        second,
                                    )}
                                {offered &&
                                    second &&
                                    hasLate &&
                                    amount(
                                        'second_late_amount',
                                        'Tarif normal',
                                        second,
                                    )}
                            </div>
                            {offered && (
                                <TranslatableField
                                    id={`fee-${category.key}-description`}
                                    label="Ce que couvre ce tarif"
                                    inline
                                    value={fee.description}
                                    onChange={(description) =>
                                        update(category.key, { description })
                                    }
                                    locales={editor.locales}
                                    mainLocale={editor.defaultLocale}
                                    errors={errors}
                                    errorKey={`fees.${category.key}.description`}
                                />
                            )}
                        </section>
                    );
                })}
            </div>

            <fieldset className="grid gap-4 border-t pt-6">
                <legend className="sr-only">Réduction et participation</legend>
                <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
                    <TextField
                        id="member_organisation"
                        label="Réduction pour les membres de"
                        optional
                        placeholder="IEEE"
                        hint="Le participant joint sa carte de membre."
                        value={data.member_organisation ?? ''}
                        error={errors.member_organisation}
                        onChange={(event) =>
                            form.setData(
                                'member_organisation',
                                event.target.value,
                            )
                        }
                    />
                    <TextField
                        id="member_discount"
                        label="Réduction (%)"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={100}
                        value={data.member_discount ?? ''}
                        error={errors.member_discount}
                        onChange={(event) =>
                            form.setData('member_discount', event.target.value)
                        }
                    />
                </div>
                <CheckField
                    id="offers_online"
                    label="Participation en ligne possible"
                    hint="Le participant choisit entre venir sur place et présenter à distance."
                    checked={data.offers_online}
                    onChange={(checked) =>
                        form.setData('offers_online', checked)
                    }
                />
                {data.offers_online && (
                    <div className="flex flex-wrap gap-x-8 gap-y-4 ps-7">
                        <AmountField
                            id="in_person_extra"
                            label="Supplément sur place"
                            currency={data.currency}
                            value={data.in_person_extra}
                            error={errors.in_person_extra}
                            onChange={(value) =>
                                form.setData('in_person_extra', value)
                            }
                        />
                        {second && (
                            <AmountField
                                id="second_in_person_extra"
                                label="Supplément sur place"
                                currency={second}
                                value={data.second_in_person_extra}
                                error={errors.second_in_person_extra}
                                onChange={(value) =>
                                    form.setData(
                                        'second_in_person_extra',
                                        value,
                                    )
                                }
                            />
                        )}
                    </div>
                )}
            </fieldset>

            <fieldset className="grid gap-4 border-t pt-6">
                <legend className="sr-only">Ouverture des inscriptions</legend>
                <CheckField
                    id="registration_open"
                    label="Ouvrir les inscriptions"
                    hint="Le bouton « S’inscrire » apparaît sur le site publié. Le montant dû est calculé avec les tarifs ci-dessus ; vous confirmez chaque inscription vous-même."
                    checked={data.registration_open}
                    onChange={(checked) =>
                        form.setData('registration_open', checked)
                    }
                />
                <TextField
                    id="registration_closes_on"
                    label="Dernier jour pour s’inscrire"
                    type="date"
                    optional
                    className="sm:w-64"
                    hint="Sans date, jusqu’à la fin de la conférence."
                    value={data.registration_closes_on ?? ''}
                    error={errors.registration_closes_on}
                    onChange={(event) =>
                        form.setData(
                            'registration_closes_on',
                            event.target.value,
                        )
                    }
                />
                <TranslatableField
                    id="registration_note"
                    label="Comment régler les frais"
                    hint="Affiché après l’inscription : coordonnées bancaires, bon de commande, contact…"
                    multiline
                    value={data.registration_note}
                    onChange={(value) =>
                        form.setData('registration_note', value)
                    }
                    locales={editor.locales}
                    mainLocale={editor.defaultLocale}
                    errors={errors}
                    errorKey="registration_note"
                />
            </fieldset>
        </EditorForm>
    );
}

export default function Fees({
    editor,
    currency,
    currencies,
    fees,
    settings,
}: {
    editor: EditorSummary;
    currency: string;
    currencies: string[];
    fees: Record<FeeCategory, FeeInput>;
    settings: Settings;
}) {
    const initial = { currency, fees, ...settings };

    return (
        <>
            <Head title={`Frais - ${editor.acronym}`} />
            <FeesForm
                key={JSON.stringify(initial)}
                editor={editor}
                initial={initial}
                currencies={currencies}
            />
        </>
    );
}
