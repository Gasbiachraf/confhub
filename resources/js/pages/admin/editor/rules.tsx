import { Head, useForm } from '@inertiajs/react';
import DocumentsController from '@/actions/App/Http/Controllers/Admin/Editor/DocumentsController';
import RulesController from '@/actions/App/Http/Controllers/Admin/Editor/RulesController';
import CheckField from '@/components/admin/check-field';
import DocumentUpload from '@/components/admin/document-upload';
import EditorForm from '@/components/admin/editor-form';
import { Field, selectClassName, TextField } from '@/components/admin/field';
import TranslatableField from '@/components/admin/translatable-field';
import type { EditorSummary, FormErrors, Translations } from '@/types/admin';

type Rules = {
    min_pages: number | string | null;
    max_pages: number | string | null;
    guidelines: Translations;
    copyright_required: boolean;
    copyright_publisher: string | null;
    copyright_title: string | null;
    copyright_record: string | null;
};

type Publisher = { value: string; label: string };

function RulesForm({
    editor,
    initial,
    publishers,
}: {
    editor: EditorSummary;
    initial: Rules;
    publishers: Publisher[];
}) {
    const form = useForm<Rules>(initial);
    const errors = form.errors as FormErrors;

    return (
        <EditorForm
            title="Règles des articles"
            description="Ce qu’un article doit respecter. Le nombre de pages est vérifié au dépôt ; les consignes et le modèle sont publiés sur la page « Consignes aux auteurs »."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            onSubmit={() =>
                form.put(RulesController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            <fieldset className="grid gap-4">
                <legend className="mb-3 font-medium">Longueur</legend>
                <div className="grid gap-4 sm:grid-cols-3">
                    <TextField
                        id="min_pages"
                        label="Pages, au moins"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        optional
                        value={form.data.min_pages ?? ''}
                        error={errors.min_pages}
                        onChange={(event) =>
                            form.setData('min_pages', event.target.value)
                        }
                    />
                    <TextField
                        id="max_pages"
                        label="Pages, au plus"
                        type="number"
                        inputMode="numeric"
                        min={1}
                        optional
                        value={form.data.max_pages ?? ''}
                        error={errors.max_pages}
                        onChange={(event) =>
                            form.setData('max_pages', event.target.value)
                        }
                    />
                </div>
            </fieldset>

            <TranslatableField
                id="guidelines"
                label="Consignes aux auteurs"
                hint="Format, langue acceptée, anonymat, plagiat… Séparez les paragraphes par une ligne vide."
                multiline
                value={form.data.guidelines}
                onChange={(value) => form.setData('guidelines', value)}
                locales={editor.locales}
                mainLocale={editor.defaultLocale}
                errors={errors}
                errorKey="guidelines"
            />

            <fieldset className="grid gap-4 border-t pt-6">
                <legend className="sr-only">Cession de copyright</legend>
                <CheckField
                    id="copyright_required"
                    label="Demander le formulaire de copyright"
                    hint="L’auteur d’un article accepté dépose le formulaire signé, que vous validez ou renvoyez."
                    checked={form.data.copyright_required}
                    error={errors.copyright_required}
                    onChange={(checked) =>
                        form.setData('copyright_required', checked)
                    }
                />
                {form.data.copyright_required && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field
                            id="copyright_publisher"
                            label="Éditeur des actes"
                            error={errors.copyright_publisher}
                        >
                            <select
                                id="copyright_publisher"
                                className={selectClassName}
                                value={form.data.copyright_publisher ?? ''}
                                aria-invalid={
                                    errors.copyright_publisher
                                        ? true
                                        : undefined
                                }
                                onChange={(event) =>
                                    form.setData(
                                        'copyright_publisher',
                                        event.target.value,
                                    )
                                }
                            >
                                <option value="" disabled>
                                    Choisir
                                </option>
                                {publishers.map((publisher) => (
                                    <option
                                        key={publisher.value}
                                        value={publisher.value}
                                    >
                                        {publisher.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        {form.data.copyright_publisher === 'ieee' && (
                            <>
                                <TextField
                                    id="copyright_record"
                                    label="Numéro de conférence IEEE"
                                    hint="Donné par IEEE à l’enregistrement, par exemple 61234."
                                    optional
                                    value={form.data.copyright_record ?? ''}
                                    error={errors.copyright_record}
                                    onChange={(event) =>
                                        form.setData(
                                            'copyright_record',
                                            event.target.value,
                                        )
                                    }
                                />
                                <TextField
                                    id="copyright_title"
                                    label="Titre de la publication"
                                    hint="Tel qu’enregistré chez IEEE. Avec le numéro, il ouvre à l’auteur le formulaire IEEE déjà rempli."
                                    optional
                                    className="sm:col-span-2"
                                    value={form.data.copyright_title ?? ''}
                                    error={errors.copyright_title}
                                    onChange={(event) =>
                                        form.setData(
                                            'copyright_title',
                                            event.target.value,
                                        )
                                    }
                                />
                            </>
                        )}
                    </div>
                )}
            </fieldset>
        </EditorForm>
    );
}

export default function RulesPage({
    editor,
    rules,
    publishers,
    files,
}: {
    editor: EditorSummary;
    rules: Rules;
    publishers: Publisher[];
    files: { template: string | null; copyright: string | null };
}) {
    const url = (document: 'template' | 'copyright') =>
        DocumentsController.store.url({ conference: editor.id, document });

    return (
        <>
            <Head title={`Règles des articles - ${editor.acronym}`} />
            <div className="grid gap-10">
                <RulesForm
                    key={JSON.stringify(rules)}
                    editor={editor}
                    initial={rules}
                    publishers={publishers}
                />
                <section aria-labelledby="documents" className="grid gap-4">
                    <div>
                        <h3 id="documents" className="text-lg font-semibold">
                            Fichiers à télécharger par les auteurs
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Envoyés dès que vous les choisissez.
                        </p>
                    </div>
                    <DocumentUpload
                        label="Modèle d’article"
                        hint="Word, LaTeX (.zip ou .tex) ou PDF, 10 Mo au plus."
                        accept=".docx,.doc,.zip,.pdf,.tex"
                        name={files.template}
                        url={url('template')}
                    />
                    {rules.copyright_required && (
                        <DocumentUpload
                            label="Formulaire de copyright vierge"
                            hint="Le document que l’auteur signe puis dépose. PDF ou Word, 10 Mo au plus."
                            accept=".pdf,.docx,.doc"
                            name={files.copyright}
                            url={url('copyright')}
                        />
                    )}
                </section>
            </div>
        </>
    );
}
