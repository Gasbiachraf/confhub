import { Head, useForm } from '@inertiajs/react';
import GeneralController from '@/actions/App/Http/Controllers/Admin/Editor/GeneralController';
import ImagesController from '@/actions/App/Http/Controllers/Admin/Editor/ImagesController';
import EditorForm from '@/components/admin/editor-form';
import { Field, selectClassName, TextField } from '@/components/admin/field';
import ImageUpload from '@/components/admin/image-upload';
import TranslatableField from '@/components/admin/translatable-field';
import InputError from '@/components/input-error';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { slugify } from '@/lib/admin';
import { localeNames, readableOn } from '@/lib/conference';
import type { EditorSummary, FormErrors, Translations } from '@/types/admin';
import type { Locale } from '@/types/conference';

type General = {
    acronym: string;
    slug: string;
    locales: Locale[];
    default_locale: Locale;
    accent_color: string;
    contact_email: string | null;
    name: Translations;
    tagline: Translations;
    description: Translations;
    venue: Translations;
};

const allLocales: Locale[] = ['fr', 'en', 'ar'];

function GeneralForm({
    editor,
    initial,
    establishmentSlug,
    cover,
}: {
    editor: EditorSummary;
    initial: General;
    establishmentSlug: string;
    cover: string | null;
}) {
    const form = useForm<General>(initial);
    const errors = form.errors as FormErrors;
    const { locales, default_locale: main } = form.data;
    const hexValid = /^#[0-9a-fA-F]{6}$/.test(form.data.accent_color);

    const toggleLocale = (locale: Locale, on: boolean) => {
        const next = allLocales.filter((item) =>
            item === locale ? on : locales.includes(item),
        );

        form.setData((data) => ({
            ...data,
            locales: next,
            default_locale: next.includes(data.default_locale)
                ? data.default_locale
                : (next[0] ?? data.default_locale),
        }));
    };

    const translatable = (
        name: 'name' | 'tagline' | 'description' | 'venue',
        label: string,
        extra: Partial<React.ComponentProps<typeof TranslatableField>> = {},
    ) => (
        <TranslatableField
            id={name}
            label={label}
            value={form.data[name]}
            onChange={(value) => form.setData(name, value)}
            locales={locales.length ? locales : [main]}
            mainLocale={main}
            errors={errors}
            errorKey={name}
            {...extra}
        />
    );

    return (
        <EditorForm
            title="Général"
            description="Ce qui identifie la conférence sur son site : son nom, ses langues, son adresse et sa couleur."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            onSubmit={() =>
                form.put(GeneralController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
                <TextField
                    id="acronym"
                    label="Sigle"
                    value={form.data.acronym}
                    error={errors.acronym}
                    required
                    onChange={(event) =>
                        form.setData('acronym', event.target.value)
                    }
                />
                <TextField
                    id="slug"
                    label="Adresse du site"
                    value={form.data.slug}
                    error={errors.slug}
                    required
                    hint={
                        form.data.slug !== initial.slug ? (
                            <span className="text-amber-700 dark:text-amber-400">
                                L’ancienne adresse /{establishmentSlug}/
                                {initial.slug} ne fonctionnera plus.
                            </span>
                        ) : (
                            <>
                                /{establishmentSlug}/
                                <span className="font-medium text-foreground">
                                    {form.data.slug}
                                </span>
                            </>
                        )
                    }
                    onChange={(event) =>
                        form.setData('slug', slugify(event.target.value))
                    }
                />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <fieldset className="grid content-start gap-3">
                    <legend className="mb-1.5 text-sm font-medium">
                        Langues du site
                    </legend>
                    {allLocales.map((locale) => (
                        <label
                            key={locale}
                            className="flex items-center gap-2.5 text-sm"
                        >
                            <Checkbox
                                checked={locales.includes(locale)}
                                onCheckedChange={(checked) =>
                                    toggleLocale(locale, checked === true)
                                }
                            />
                            {localeNames[locale]}
                        </label>
                    ))}
                    <InputError message={errors.locales} />
                </fieldset>
                <Field
                    id="default_locale"
                    label="Langue principale"
                    hint="Le site s’ouvre dans cette langue. Les textes non traduits s’y affichent."
                    error={errors.default_locale}
                >
                    <select
                        id="default_locale"
                        className={selectClassName}
                        value={main}
                        onChange={(event) =>
                            form.setData(
                                'default_locale',
                                event.target.value as Locale,
                            )
                        }
                    >
                        {locales.map((locale) => (
                            <option key={locale} value={locale}>
                                {localeNames[locale]}
                            </option>
                        ))}
                    </select>
                </Field>
            </div>

            {translatable('name', 'Nom complet', { required: true })}
            {translatable('tagline', 'Accroche', {
                hint: 'Une phrase sous le nom, en haut du site.',
            })}
            {translatable('description', 'Présentation', {
                multiline: true,
                hint: 'Séparez les paragraphes par une ligne vide.',
            })}
            {translatable('venue', 'Lieu', {
                placeholder: 'Faculté des Sciences et Techniques, Tanger',
            })}

            <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                    id="contact_email"
                    type="email"
                    label="E-mail de contact"
                    optional
                    value={form.data.contact_email ?? ''}
                    error={errors.contact_email}
                    onChange={(event) =>
                        form.setData('contact_email', event.target.value)
                    }
                />
                <Field
                    id="accent_color"
                    label="Couleur du site"
                    error={errors.accent_color}
                    hint="Utilisée pour l’en-tête et les accents."
                >
                    <div className="flex items-center gap-2">
                        <input
                            type="color"
                            aria-label="Choisir la couleur"
                            className="h-9 w-12 cursor-pointer rounded-md border bg-transparent p-1"
                            value={
                                hexValid ? form.data.accent_color : '#000000'
                            }
                            onChange={(event) =>
                                form.setData('accent_color', event.target.value)
                            }
                        />
                        <Input
                            id="accent_color"
                            className="w-28 font-mono uppercase"
                            value={form.data.accent_color}
                            maxLength={7}
                            onChange={(event) =>
                                form.setData('accent_color', event.target.value)
                            }
                        />
                        {hexValid && (
                            <span
                                className="rounded-md px-3 py-1.5 text-sm font-semibold"
                                style={{
                                    background: form.data.accent_color,
                                    color: readableOn(form.data.accent_color),
                                }}
                            >
                                {form.data.acronym || 'Aperçu'}
                            </span>
                        )}
                    </div>
                </Field>
            </div>

            <ImageUpload
                label="Photo de couverture (facultatif)"
                hint="Affichée en fond de la page d’accueil, teintée de la couleur principale. JPEG, PNG ou WebP, 1 200 pixels de large au moins, 5 Mo au plus."
                image={cover}
                uploadUrl={ImagesController.storeCover.url(editor.id)}
                disabledReason={
                    form.isDirty
                        ? 'Enregistrez d’abord vos modifications pour changer la photo.'
                        : undefined
                }
                className="max-w-xl"
            />
        </EditorForm>
    );
}

export default function General({
    editor,
    general,
    establishmentSlug,
    cover,
}: {
    editor: EditorSummary;
    general: General;
    establishmentSlug: string;
    cover: string | null;
}) {
    return (
        <>
            <Head title={`Général - ${editor.acronym}`} />
            {/* Remount with fresh values after each save. */}
            <GeneralForm
                key={JSON.stringify(general)}
                editor={editor}
                initial={general}
                establishmentSlug={establishmentSlug}
                cover={cover}
            />
        </>
    );
}
