import { Head, Link, useForm } from '@inertiajs/react';
import { CalendarDays, ExternalLink, Plus } from 'lucide-react';
import { useState } from 'react';
import ConferenceController from '@/actions/App/Http/Controllers/Admin/ConferenceController';
import GeneralController from '@/actions/App/Http/Controllers/Admin/Editor/GeneralController';
import EstablishmentController from '@/actions/App/Http/Controllers/Admin/EstablishmentController';
import { TextField } from '@/components/admin/field';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/layouts/conference-editor-layout';
import { slugify } from '@/lib/admin';
import { dashboard } from '@/routes';

type DashboardConference = {
    id: number;
    acronym: string;
    name: string | null;
    published: boolean;
    path: string;
    startsOn: string;
    endsOn: string;
    updatedAt: string | null;
    missing: number;
};

type DashboardEstablishment = {
    id: number;
    name: string;
    city: string | null;
    conferences: DashboardConference[];
};

function dateRange(from: string, to: string): string {
    return new Intl.DateTimeFormat('fr', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).formatRange(new Date(`${from}T00:00:00Z`), new Date(`${to}T00:00:00Z`));
}

function CreateEstablishment() {
    const form = useForm({ name: '', slug: '', city: '' });
    const [slugTouched, setSlugTouched] = useState(false);

    return (
        <section className="mx-auto w-full max-w-xl px-4 py-10">
            <h1 className="text-2xl font-semibold tracking-tight">
                Créez votre établissement
            </h1>
            <p className="mt-2 text-muted-foreground">
                Université, école ou laboratoire : c’est l’espace qui regroupe
                vos conférences. Vous pourrez inviter votre équipe ensuite.
            </p>

            <form
                className="mt-8 grid gap-6"
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post(EstablishmentController.store.url());
                }}
            >
                <TextField
                    id="name"
                    label="Nom de l’établissement"
                    value={form.data.name}
                    error={form.errors.name}
                    autoComplete="organization"
                    placeholder="Faculté des Sciences et Techniques de Tanger"
                    required
                    onChange={(event) => {
                        form.setData((data) => ({
                            ...data,
                            name: event.target.value,
                            slug: slugTouched
                                ? data.slug
                                : slugify(event.target.value),
                        }));
                    }}
                />
                <TextField
                    id="slug"
                    label="Adresse"
                    value={form.data.slug}
                    error={form.errors.slug}
                    hint={
                        <>
                            Vos conférences seront à{' '}
                            <span className="font-medium text-foreground">
                                /{form.data.slug || 'adresse'}/…
                            </span>
                        </>
                    }
                    required
                    onChange={(event) => {
                        setSlugTouched(true);
                        form.setData('slug', slugify(event.target.value));
                    }}
                />
                <TextField
                    id="city"
                    label="Ville"
                    optional
                    value={form.data.city}
                    error={form.errors.city}
                    autoComplete="address-level2"
                    onChange={(event) =>
                        form.setData('city', event.target.value)
                    }
                />
                <Button
                    type="submit"
                    className="w-full sm:w-fit"
                    disabled={form.processing}
                >
                    Créer l’établissement
                </Button>
            </form>
        </section>
    );
}

function ConferenceRow({ conference }: { conference: DashboardConference }) {
    return (
        <li className="relative flex flex-col gap-3 border-t py-4 first:border-t-0 sm:flex-row sm:items-center sm:gap-6">
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <Link
                        href={GeneralController.edit.url(conference.id)}
                        className="text-lg font-semibold after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
                    >
                        {conference.acronym}
                    </Link>
                    <StatusBadge published={conference.published} />
                </div>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    {conference.name}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarDays className="size-4" aria-hidden="true" />
                    {dateRange(conference.startsOn, conference.endsOn)}
                </p>
                {!conference.published && conference.missing > 0 && (
                    <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
                        {conference.missing === 1
                            ? '1 élément requis avant de publier'
                            : `${conference.missing} éléments requis avant de publier`}
                    </p>
                )}
            </div>
            <Button
                variant="ghost"
                size="sm"
                asChild
                className="relative w-fit"
            >
                <a href={conference.path} target="_blank" rel="noreferrer">
                    {conference.published ? 'Voir le site' : 'Prévisualiser'}
                    <ExternalLink className="size-4" aria-hidden="true" />
                    <span className="sr-only">(nouvel onglet)</span>
                </a>
            </Button>
        </li>
    );
}

export default function Dashboard({
    establishments,
}: {
    establishments: DashboardEstablishment[];
}) {
    if (establishments.length === 0) {
        return (
            <>
                <Head title="Bienvenue" />
                <CreateEstablishment />
            </>
        );
    }

    return (
        <>
            <Head title="Mes conférences" />
            <div className="grid gap-10 px-4 py-6 lg:px-6">
                <h1 className="text-2xl font-semibold tracking-tight">
                    Mes conférences
                </h1>

                {establishments.map((establishment) => (
                    <section
                        key={establishment.id}
                        aria-labelledby={`establishment-${establishment.id}`}
                        className="max-w-4xl"
                    >
                        <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h2
                                    id={`establishment-${establishment.id}`}
                                    className="text-lg font-semibold"
                                >
                                    {establishment.name}
                                </h2>
                                {establishment.city && (
                                    <p className="text-sm text-muted-foreground">
                                        {establishment.city}
                                    </p>
                                )}
                            </div>
                            <Button asChild>
                                <Link
                                    href={ConferenceController.create.url({
                                        query: {
                                            establishment: establishment.id,
                                        },
                                    })}
                                >
                                    <Plus
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Nouvelle conférence
                                </Link>
                            </Button>
                        </div>

                        {establishment.conferences.length === 0 ? (
                            <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                                Aucune conférence pour l’instant. Créez la
                                première : il suffit d’un nom, d’une adresse et
                                des dates clés.
                            </p>
                        ) : (
                            <ul className="rounded-lg border px-4">
                                {establishment.conferences.map((conference) => (
                                    <ConferenceRow
                                        key={conference.id}
                                        conference={conference}
                                    />
                                ))}
                            </ul>
                        )}
                    </section>
                ))}
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Mes conférences', href: dashboard() }],
};
