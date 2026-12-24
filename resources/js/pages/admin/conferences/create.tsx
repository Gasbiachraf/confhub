import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import ConferenceController from '@/actions/App/Http/Controllers/Admin/ConferenceController';
import DateFields from '@/components/admin/date-fields';
import { Field, selectClassName, TextField } from '@/components/admin/field';
import { Button } from '@/components/ui/button';
import { slugify } from '@/lib/admin';
import { dashboard } from '@/routes';
import type { FormErrors } from '@/types/admin';

type Establishment = { id: number; name: string; slug: string };

export default function CreateConference({
    establishments,
    selected,
}: {
    establishments: Establishment[];
    selected: number;
}) {
    const form = useForm({
        establishment_id: selected,
        acronym: '',
        name: '',
        slug: '',
        submission_deadline: '',
        notification_date: '',
        final_version_deadline: '',
        starts_on: '',
        ends_on: '',
    });
    const [slugTouched, setSlugTouched] = useState(false);
    const errors = form.errors as FormErrors;
    const establishment =
        establishments.find((item) => item.id === form.data.establishment_id) ??
        establishments[0];

    return (
        <>
            <Head title="Nouvelle conférence" />
            <div className="max-w-3xl px-4 py-6 lg:px-6">
                <h1 className="text-2xl font-semibold tracking-tight">
                    Nouvelle conférence
                </h1>
                <p className="mt-2 max-w-[65ch] text-muted-foreground">
                    Commencez par l’essentiel. La conférence est créée en
                    brouillon : vous complétez ensuite les thèmes, les frais,
                    les comités et le programme, puis vous la publiez.
                </p>

                <form
                    noValidate
                    className="mt-8 grid gap-8"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post(ConferenceController.store.url());
                    }}
                >
                    {establishments.length > 1 && (
                        <Field
                            id="establishment_id"
                            label="Établissement"
                            error={errors.establishment_id}
                        >
                            <select
                                id="establishment_id"
                                className={selectClassName}
                                value={form.data.establishment_id}
                                onChange={(event) =>
                                    form.setData(
                                        'establishment_id',
                                        Number(event.target.value),
                                    )
                                }
                            >
                                {establishments.map((item) => (
                                    <option key={item.id} value={item.id}>
                                        {item.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    )}

                    <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
                        <TextField
                            id="acronym"
                            label="Sigle"
                            placeholder="CIMSA 2027"
                            value={form.data.acronym}
                            error={errors.acronym}
                            required
                            onChange={(event) =>
                                form.setData((data) => ({
                                    ...data,
                                    acronym: event.target.value,
                                    slug: slugTouched
                                        ? data.slug
                                        : slugify(event.target.value),
                                }))
                            }
                        />
                        <TextField
                            id="name"
                            label="Nom complet (en français)"
                            placeholder="Conférence internationale sur…"
                            value={form.data.name}
                            error={errors.name}
                            hint="Vous pourrez ajouter l’anglais et l’arabe ensuite."
                            required
                            onChange={(event) =>
                                form.setData('name', event.target.value)
                            }
                        />
                    </div>

                    <TextField
                        id="slug"
                        label="Adresse du site"
                        value={form.data.slug}
                        error={errors.slug}
                        hint={
                            <>
                                Le site sera à{' '}
                                <span className="font-medium text-foreground">
                                    /{establishment.slug}/
                                    {form.data.slug || 'adresse'}
                                </span>
                            </>
                        }
                        required
                        onChange={(event) => {
                            setSlugTouched(true);
                            form.setData('slug', slugify(event.target.value));
                        }}
                    />

                    <DateFields
                        data={form.data}
                        errors={errors}
                        onChange={(field, value) =>
                            form.setData({ ...form.data, [field]: value })
                        }
                    />

                    <div className="flex flex-wrap gap-3">
                        <Button type="submit" disabled={form.processing}>
                            Créer le brouillon
                        </Button>
                        <Button variant="ghost" asChild>
                            <Link href={dashboard()}>Annuler</Link>
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

CreateConference.layout = {
    breadcrumbs: [
        { title: 'Mes conférences', href: dashboard() },
        { title: 'Nouvelle conférence', href: ConferenceController.create() },
    ],
};
