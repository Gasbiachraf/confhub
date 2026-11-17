import { Head, useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import TopicsController from '@/actions/App/Http/Controllers/Admin/Editor/TopicsController';
import EditorForm from '@/components/admin/editor-form';
import ListRow from '@/components/admin/list-row';
import TranslatableField from '@/components/admin/translatable-field';
import { Button } from '@/components/ui/button';
import { move, newRowKey } from '@/lib/admin';
import type { EditorSummary, FormErrors, Translations } from '@/types/admin';

type Topic = {
    _key: string;
    id: number | null;
    name: Translations;
    description: Translations;
};

function TopicsForm({
    editor,
    initial,
}: {
    editor: EditorSummary;
    initial: Topic[];
}) {
    const form = useForm<{ topics: Topic[] }>({ topics: initial });
    const errors = form.errors as FormErrors;
    const topics = form.data.topics;

    const update = (index: number, patch: Partial<Topic>) =>
        form.setData(
            'topics',
            topics.map((topic, i) =>
                i === index ? { ...topic, ...patch } : topic,
            ),
        );

    return (
        <EditorForm
            title="Thèmes"
            description="Les thèmes de l’appel à communications. Chaque auteur soumettra son article dans l’un d’eux. Au moins un thème est requis pour publier."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            onSubmit={() =>
                form.put(TopicsController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            {topics.length === 0 ? (
                <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                    Aucun thème. Ajoutez le premier, par exemple « Science des
                    données et apprentissage automatique ».
                </p>
            ) : (
                <ol className="grid gap-3">
                    {topics.map((topic, index) => (
                        <ListRow
                            key={topic._key}
                            title={`Thème ${index + 1}`}
                            index={index}
                            count={topics.length}
                            onMove={(offset) =>
                                form.setData(
                                    'topics',
                                    move(topics, index, offset),
                                )
                            }
                            onRemove={() =>
                                form.setData(
                                    'topics',
                                    topics.filter((_, i) => i !== index),
                                )
                            }
                        >
                            <TranslatableField
                                id={`topic-${topic._key}-name`}
                                label="Intitulé"
                                required
                                inline
                                value={topic.name}
                                onChange={(name) => update(index, { name })}
                                locales={editor.locales}
                                mainLocale={editor.defaultLocale}
                                errors={errors}
                                errorKey={`topics.${index}.name`}
                            />
                            <TranslatableField
                                id={`topic-${topic._key}-description`}
                                label="Précisions"
                                inline
                                value={topic.description}
                                onChange={(description) =>
                                    update(index, { description })
                                }
                                locales={editor.locales}
                                mainLocale={editor.defaultLocale}
                                errors={errors}
                                errorKey={`topics.${index}.description`}
                                placeholder="Sous-thèmes, mots-clés…"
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
                    form.setData('topics', [
                        ...topics,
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
                Ajouter un thème
            </Button>
        </EditorForm>
    );
}

export default function Topics({
    editor,
    topics,
}: {
    editor: EditorSummary;
    topics: Omit<Topic, '_key'>[];
}) {
    const initial = topics.map((topic) => ({
        ...topic,
        _key: `id-${topic.id}`,
    }));

    return (
        <>
            <Head title={`Thèmes - ${editor.acronym}`} />
            <TopicsForm
                key={JSON.stringify(topics)}
                editor={editor}
                initial={initial}
            />
        </>
    );
}
