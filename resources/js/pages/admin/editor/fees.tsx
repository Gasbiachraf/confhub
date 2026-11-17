import { Head, useForm } from '@inertiajs/react';
import FeesController from '@/actions/App/Http/Controllers/Admin/Editor/FeesController';
import EditorForm from '@/components/admin/editor-form';
import { Field, selectClassName } from '@/components/admin/field';
import TranslatableField from '@/components/admin/translatable-field';
import { Input } from '@/components/ui/input';
import type { EditorSummary, FormErrors, Translations } from '@/types/admin';
import type { Fee } from '@/types/conference';

type Category = Fee['category'];
type FeeInput = { amount: number | string | null; description: Translations };
type FeesData = { currency: string; fees: Record<Category, FeeInput> };

const categories: { key: Category; label: string; hint: string }[] = [
    {
        key: 'student',
        label: 'Étudiant',
        hint: 'Doctorants et étudiants en master.',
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
];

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

    const update = (category: Category, patch: Partial<FeeInput>) =>
        form.setData('fees', {
            ...form.data.fees,
            [category]: { ...form.data.fees[category], ...patch },
        });

    return (
        <EditorForm
            title="Frais d’inscription"
            description="Un tarif par catégorie de participant. Laissez le montant vide pour une catégorie que vous ne proposez pas. Au moins un tarif est requis pour publier."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            // An emptied amount arrives as "" and becomes null on the server
            // (ConvertEmptyStringsToNull), which means "not offered".
            onSubmit={() =>
                form.put(FeesController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            <Field
                id="currency"
                label="Devise"
                error={errors.currency}
                className="w-40"
            >
                <select
                    id="currency"
                    className={selectClassName}
                    value={form.data.currency}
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

            <div className="grid gap-3">
                {categories.map((category) => {
                    const fee = form.data.fees[category.key];
                    const amountError = errors[`fees.${category.key}.amount`];
                    const offered = fee.amount !== null && fee.amount !== '';

                    return (
                        <section
                            key={category.key}
                            aria-labelledby={`fee-${category.key}`}
                            className="grid gap-4 rounded-lg border bg-card p-4"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <h3
                                        id={`fee-${category.key}`}
                                        className="font-medium"
                                    >
                                        {category.label}
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        {offered
                                            ? category.hint
                                            : 'Non proposé'}
                                    </p>
                                </div>
                                <div className="grid gap-1">
                                    <label
                                        htmlFor={`amount-${category.key}`}
                                        className="sr-only"
                                    >
                                        Montant {category.label}
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <Input
                                            id={`amount-${category.key}`}
                                            type="number"
                                            inputMode="numeric"
                                            min={0}
                                            step={1}
                                            className="w-32 text-end tabular-nums"
                                            placeholder="Montant"
                                            value={fee.amount ?? ''}
                                            aria-invalid={
                                                amountError ? true : undefined
                                            }
                                            onChange={(event) =>
                                                update(category.key, {
                                                    amount: event.target.value,
                                                })
                                            }
                                        />
                                        <span className="text-sm text-muted-foreground">
                                            {form.data.currency}
                                        </span>
                                    </div>
                                    {amountError && (
                                        <p className="text-sm text-red-600 dark:text-red-400">
                                            {amountError}
                                        </p>
                                    )}
                                </div>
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
        </EditorForm>
    );
}

export default function Fees({
    editor,
    currency,
    currencies,
    fees,
}: {
    editor: EditorSummary;
    currency: string;
    currencies: string[];
    fees: Record<Category, FeeInput>;
}) {
    const initial = { currency, fees };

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
