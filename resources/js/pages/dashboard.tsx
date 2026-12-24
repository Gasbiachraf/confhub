import { Head, Link, useForm } from '@inertiajs/react';
import { CalendarDays, ClipboardCheck, ExternalLink, Plus } from 'lucide-react';
import { useState } from 'react';
import ConferenceController from '@/actions/App/Http/Controllers/Admin/ConferenceController';
import GeneralController from '@/actions/App/Http/Controllers/Admin/Editor/GeneralController';
import EstablishmentController from '@/actions/App/Http/Controllers/Admin/EstablishmentController';
import ReviewController from '@/actions/App/Http/Controllers/Reviews/ReviewController';
import { TextField } from '@/components/admin/field';
import { SubmissionStatusBadge } from '@/components/submission-status';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/layouts/conference-editor-layout';
import { formatAdminDay, slugify } from '@/lib/admin';
import { daysUntil } from '@/lib/conference';
import { dashboard } from '@/routes';
import { index as reviewsIndex } from '@/routes/reviews';
import type { SubmissionStatus } from '@/types/submissions';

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

/** A conference of another establishment the user helps to run. */
type OrganisedConference = DashboardConference & { establishment: string };

type PendingReview = {
    id: number;
    dueOn: string;
    title: string;
    conference: string;
};

type MySubmission = {
    id: number;
    number: number;
    title: string;
    status: SubmissionStatus;
    conference: string;
    url: string;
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

function CreateEstablishment({ compact = false }: { compact?: boolean }) {
    const form = useForm({ name: '', slug: '', city: '' });
    const [slugTouched, setSlugTouched] = useState(false);
    const Heading = compact ? 'h2' : 'h1';

    return (
        <section
            className={
                compact
                    ? 'w-full max-w-xl rounded-lg border p-5'
                    : 'mx-auto w-full max-w-xl px-4 py-10'
            }
        >
            <Heading
                className={
                    compact
                        ? 'text-lg font-semibold'
                        : 'text-2xl font-semibold tracking-tight'
                }
            >
                Créez votre établissement
            </Heading>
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

function OrganiseCard() {
    const [open, setOpen] = useState(false);

    return open ? (
        <CreateEstablishment compact />
    ) : (
        <div className="flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed p-5">
            <p className="text-muted-foreground">
                Vous organisez une conférence ? Créez l’espace de votre
                établissement.
            </p>
            <Button variant="outline" onClick={() => setOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                Créer un établissement
            </Button>
        </div>
    );
}

function PendingReviews({ reviews }: { reviews: PendingReview[] }) {
    return (
        <section aria-labelledby="pending-reviews" className="max-w-4xl">
            <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
                <h2 id="pending-reviews" className="text-lg font-semibold">
                    Évaluations à rendre
                </h2>
                <Link
                    href={reviewsIndex()}
                    className="text-sm font-medium underline underline-offset-4"
                >
                    Toutes mes évaluations
                </Link>
            </div>
            <ul className="divide-y rounded-lg border">
                {reviews.map((review) => {
                    const late = daysUntil(review.dueOn) < 0;

                    return (
                        <li key={review.id}>
                            <Link
                                href={ReviewController.show.url(review.id)}
                                className="flex items-center gap-4 p-4 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                                <ClipboardCheck
                                    className="size-5 shrink-0 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium">
                                        {review.title}
                                    </span>
                                    <span
                                        className={
                                            late
                                                ? 'text-sm font-medium text-rose-700 dark:text-rose-400'
                                                : 'text-sm text-muted-foreground'
                                        }
                                    >
                                        {review.conference} ·{' '}
                                        {late
                                            ? 'en retard, attendue le '
                                            : 'avant le '}
                                        {formatAdminDay(review.dueOn)}
                                    </span>
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

function MySubmissions({ submissions }: { submissions: MySubmission[] }) {
    return (
        <section aria-labelledby="my-papers" className="max-w-4xl">
            <h2 id="my-papers" className="mb-2 text-lg font-semibold">
                Mes articles
            </h2>
            <ul className="divide-y rounded-lg border">
                {submissions.map((submission) => (
                    <li key={submission.id}>
                        <Link
                            href={submission.url}
                            className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                            <span className="min-w-0 flex-1">
                                <span className="text-sm text-muted-foreground">
                                    {submission.conference} · n°{' '}
                                    {submission.number}
                                </span>
                                <span className="block font-medium">
                                    {submission.title}
                                </span>
                            </span>
                            <SubmissionStatusBadge status={submission.status} />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function Dashboard({
    establishments,
    organised,
    pendingReviews,
    submissions,
}: {
    establishments: DashboardEstablishment[];
    organised: OrganisedConference[];
    pendingReviews: PendingReview[];
    submissions: MySubmission[];
}) {
    // A brand-new account: the only thing to do is organise a conference.
    // Authors and reviewers arrive with something to see.
    if (
        establishments.length === 0 &&
        organised.length === 0 &&
        pendingReviews.length === 0 &&
        submissions.length === 0
    ) {
        return (
            <>
                <Head title="Bienvenue" />
                <CreateEstablishment />
            </>
        );
    }

    return (
        <>
            <Head title="Accueil" />
            <div className="grid gap-10 px-4 py-6 lg:px-6">
                <h1 className="text-2xl font-semibold tracking-tight">
                    Accueil
                </h1>

                {pendingReviews.length > 0 && (
                    <PendingReviews reviews={pendingReviews} />
                )}

                {establishments.length === 0 && organised.length === 0 && (
                    <OrganiseCard />
                )}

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

                {organised.length > 0 && (
                    <section aria-labelledby="organised" className="max-w-4xl">
                        <h2
                            id="organised"
                            className="mb-2 text-lg font-semibold"
                        >
                            Conférences que vous co-organisez
                        </h2>
                        <ul className="rounded-lg border px-4">
                            {organised.map((conference) => (
                                <ConferenceRow
                                    key={conference.id}
                                    conference={{
                                        ...conference,
                                        name: `${conference.establishment} · ${conference.name ?? ''}`,
                                    }}
                                />
                            ))}
                        </ul>
                    </section>
                )}

                {submissions.length > 0 && (
                    <MySubmissions submissions={submissions} />
                )}
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Accueil', href: dashboard() }],
};
