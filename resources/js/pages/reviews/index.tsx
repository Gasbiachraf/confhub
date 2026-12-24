import { Head, Link } from '@inertiajs/react';
import { CalendarClock, CheckCircle2, ChevronRight } from 'lucide-react';
import ReviewController from '@/actions/App/Http/Controllers/Reviews/ReviewController';
import { daysUntil } from '@/lib/conference';
import { formatAdminDay } from '@/lib/admin';
import { cn } from '@/lib/utils';
import { index as reviewsIndex } from '@/routes/reviews';

type Assignment = {
    id: number;
    dueOn: string;
    submittedAt: string | null;
    open: boolean;
    round: number;
    paper: { number: number; title: string };
    conference: { acronym: string; establishment: string };
};

function dueText(day: string): { text: string; late: boolean } {
    const days = daysUntil(day);

    if (days < 0) {
        return {
            text: `En retard (attendue le ${formatAdminDay(day)})`,
            late: true,
        };
    }

    if (days === 0) {
        return { text: 'À rendre aujourd’hui', late: false };
    }

    return {
        text: `À rendre avant le ${formatAdminDay(day)} (${days === 1 ? 'demain' : `dans ${days} jours`})`,
        late: false,
    };
}

function Row({ review }: { review: Assignment }) {
    const due = dueText(review.dueOn);

    return (
        <li>
            <Link
                href={ReviewController.show.url(review.id)}
                className="flex items-center gap-4 rounded-lg p-4 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
                <span className="min-w-0 flex-1">
                    <span className="text-sm text-muted-foreground">
                        {review.conference.acronym} · Article n°{' '}
                        {review.paper.number}
                        {review.round > 1 && ` · Tour ${review.round}`}
                    </span>
                    <span className="mt-0.5 block font-medium">
                        {review.paper.title}
                    </span>
                    {review.submittedAt ? (
                        <span className="mt-1 flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2
                                className="size-4"
                                aria-hidden="true"
                            />
                            Évaluation rendue
                            {review.open && ' · modifiable jusqu’à la décision'}
                        </span>
                    ) : (
                        <span
                            className={cn(
                                'mt-1 flex items-center gap-1.5 text-sm',
                                due.late
                                    ? 'font-medium text-rose-700 dark:text-rose-400'
                                    : 'text-muted-foreground',
                            )}
                        >
                            <CalendarClock
                                className="size-4"
                                aria-hidden="true"
                            />
                            {review.open
                                ? due.text
                                : 'Décision prise sans votre évaluation'}
                        </span>
                    )}
                </span>
                <ChevronRight
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                />
            </Link>
        </li>
    );
}

export default function Reviews({ reviews }: { reviews: Assignment[] }) {
    const todo = reviews.filter((review) => review.open && !review.submittedAt);
    const done = reviews.filter((review) => !todo.includes(review));

    return (
        <>
            <Head title="Mes évaluations" />
            <div className="grid max-w-3xl gap-10 px-4 py-6 lg:px-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Mes évaluations
                    </h1>
                    <p className="mt-1 text-muted-foreground">
                        Les articles que les comités vous ont confiés.
                    </p>
                </div>

                <section aria-labelledby="todo">
                    <h2 id="todo" className="mb-2 text-lg font-semibold">
                        À évaluer{' '}
                        <span className="font-normal text-muted-foreground">
                            ({todo.length})
                        </span>
                    </h2>
                    {todo.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                            Aucune évaluation en attente. Les nouveaux articles
                            vous seront signalés par e-mail.
                        </p>
                    ) : (
                        <ul className="divide-y rounded-lg border">
                            {todo.map((review) => (
                                <Row key={review.id} review={review} />
                            ))}
                        </ul>
                    )}
                </section>

                {done.length > 0 && (
                    <section aria-labelledby="done">
                        <h2 id="done" className="mb-2 text-lg font-semibold">
                            Terminées
                        </h2>
                        <ul className="divide-y rounded-lg border">
                            {done.map((review) => (
                                <Row key={review.id} review={review} />
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </>
    );
}

Reviews.layout = {
    breadcrumbs: [{ title: 'Mes évaluations', href: reviewsIndex() }],
};
