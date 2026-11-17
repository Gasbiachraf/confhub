import { Head, useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import CityController from '@/actions/App/Http/Controllers/Admin/Editor/CityController';
import EditorForm from '@/components/admin/editor-form';
import ListRow from '@/components/admin/list-row';
import TranslatableField from '@/components/admin/translatable-field';
import { Button } from '@/components/ui/button';
import { move, newRowKey } from '@/lib/admin';
import type { EditorSummary, FormErrors, Translations } from '@/types/admin';

type Monument = {
    _key: string;
    id: number | null;
    name: Translations;
    description: Translations;
};
type CityData = {
    city_name: Translations;
    city_description: Translations;
    monuments: Monument[];
};

function CityForm({
    editor,
    initial,
}: {
    editor: EditorSummary;
    initial: CityData;
}) {
    const form = useForm<CityData>(initial);
    const errors = form.errors as FormErrors;
    const monuments = form.data.monuments;
    const shared = {
        locales: editor.locales,
        mainLocale: editor.defaultLocale,
        errors,
    };

    const update = (index: number, patch: Partial<Monument>) =>
        form.setData(
            'monuments',
            monuments.map((monument, i) =>
                i === index ? { ...monument, ...patch } : monument,
            ),
        );

    return (
        <EditorForm
            title="La ville"
            description="Présentez la ville d’accueil aux participants venus d’ailleurs : comment venir, le climat, ce qu’il faut voir."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            onSubmit={() =>
                form.put(CityController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            <TranslatableField
                {...shared}
                id="city_name"
                label="Nom de la ville"
                inline
                placeholder="Tanger"
                value={form.data.city_name}
                onChange={(value) => form.setData('city_name', value)}
                errorKey="city_name"
            />
            <TranslatableField
                {...shared}
                id="city_description"
                label="Présentation"
                multiline
                hint="Séparez les paragraphes par une ligne vide."
                value={form.data.city_description}
                onChange={(value) => form.setData('city_description', value)}
                errorKey="city_description"
            />

            <section aria-labelledby="monuments" className="grid gap-3">
                <h3
                    id="monuments"
                    className="border-b pb-2 text-base font-semibold"
                >
                    À voir
                </h3>
                {monuments.length > 0 && (
                    <ol className="grid gap-3">
                        {monuments.map((monument, index) => (
                            <ListRow
                                key={monument._key}
                                title={
                                    monument.name[editor.defaultLocale] ||
                                    `Lieu ${index + 1}`
                                }
                                index={index}
                                count={monuments.length}
                                onMove={(offset) =>
                                    form.setData(
                                        'monuments',
                                        move(monuments, index, offset),
                                    )
                                }
                                onRemove={() =>
                                    form.setData(
                                        'monuments',
                                        monuments.filter((_, i) => i !== index),
                                    )
                                }
                            >
                                <TranslatableField
                                    {...shared}
                                    id={`${monument._key}-name`}
                                    label="Nom"
                                    required
                                    inline
                                    value={monument.name}
                                    onChange={(name) => update(index, { name })}
                                    errorKey={`monuments.${index}.name`}
                                />
                                <TranslatableField
                                    {...shared}
                                    id={`${monument._key}-description`}
                                    label="Description"
                                    multiline
                                    value={monument.description}
                                    onChange={(description) =>
                                        update(index, { description })
                                    }
                                    errorKey={`monuments.${index}.description`}
                                />
                            </ListRow>
                        ))}
                    </ol>
                )}
                <Button
                    type="button"
                    variant="outline"
                    className="w-fit"
                    onClick={() =>
                        form.setData('monuments', [
                            ...monuments,
                            {
                                _key: newRowKey(),
                                id: null,
                                name: {},
                                description: {},
                            },
                        ])
                    }
                >
                    <Plus className="size-4" aria-hidden="true" />
                    Ajouter un lieu
                </Button>
            </section>
        </EditorForm>
    );
}

export default function City({
    editor,
    city,
}: {
    editor: EditorSummary;
    city: Omit<CityData, 'monuments'> & { monuments: Omit<Monument, '_key'>[] };
}) {
    const initial: CityData = {
        ...city,
        monuments: city.monuments.map((monument) => ({
            ...monument,
            _key: `id-${monument.id}`,
        })),
    };

    return (
        <>
            <Head title={`Ville - ${editor.acronym}`} />
            <CityForm
                key={JSON.stringify(city)}
                editor={editor}
                initial={initial}
            />
        </>
    );
}
