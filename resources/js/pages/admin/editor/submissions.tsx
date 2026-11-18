import { Head, Link } from '@inertiajs/react';
import { ChevronRight, FileCheck2 } from 'lucide-react';
import SubmissionsController from '@/actions/App/Http/Controllers/Admin/Editor/SubmissionsController';
import {
    statusLabels,
    SubmissionStatusBadge,
} from '@/components/submission-status';
import { formatAdminDay } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';
import type { AdminPaperRow, SubmissionStatus } from '@/types/submissions';

const filters: (SubmissionStatus | null)[] = [
    null,
    'submitted',
    'under_review',
    'accepted',
    'rejected',
    'withdrawn',
];

export default function Submissions({
    editor,
    submissions,
    counts,
    status,
}: {
    editor: EditorSummary;
    submissions: AdminPaperRow[];
    counts: Partial<Record<SubmissionStatus, number>>;
    status: SubmissionStatus | null;
}) {
    const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);

    return (
        <>
            <Head title={`Soumissions - ${editor.acronym}`} />
            <div className="grid gap-6">
                <div>
                    <h2 className="text-xl font-semibold">Soumissions</h2>
                    <p className="mt-1 text-muted-foreground">
                        Confiez chaque article à 2 ou 3 évaluateurs, puis prenez
                        la décision au vu des évaluations.
                    </p>
                </div>

                <nav aria-label="Filtrer par statut">
                    <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
                        {filters.map((filter) => {
                            const count = filter
                                ? (counts[filter] ?? 0)
                                : total;
                            const current = filter === status;

                            return (
                                <li key={filter ?? 'all'} className="shrink-0">
                                    <Link
                                        href={SubmissionsController.index.url(
                                            editor.id,
                                            {
                                                query: filter
                                                    ? { status: filter }
                                                    : {},
                                            },
                                        )}
                                        aria-current={
                                            current ? 'page' : undefined
                                        }
                                        preserveScroll
                                        className={cn(
                                            'flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                            current
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'hover:bg-muted',
                                        )}
                                    >
                                        {filter ? statusLabels[filter] : 'Tous'}
                                        <span className="tabular-nums opacity-70">
                                            {count}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                {submissions.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                        {total === 0
                            ? editor.published
                                ? 'Aucun article pour l’instant. Les auteurs soumettent depuis le site de la conférence.'
                                : 'Aucun article. Publiez le site pour ouvrir l’appel à communications.'
                            : 'Aucun article avec ce statut.'}
                    </p>
                ) : (
                    <ul className="divide-y rounded-lg border">
                        {submissions.map((submission) => (
                            <li key={submission.id}>
                                <Link
                                    href={SubmissionsController.show.url({
                                        conference: editor.id,
                                        submission: submission.id,
                                    })}
                                    className="flex items-center gap-4 p-4 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                >
                                    <span className="w-10 shrink-0 text-sm text-muted-foreground tabular-nums">
                                        n° {submission.number}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-medium">
                                            {submission.title}
                                        </span>
                                        <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                                            {submission.authors}
                                            {submission.topic &&
                                                ` · ${submission.topic}`}
                                        </span>
                                        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                                            <SubmissionStatusBadge
                                                status={submission.status}
                                            />
                                            {submission.reviewsAssigned > 0 && (
                                                <span>
                                                    {submission.reviewsDone}/
                                                    {submission.reviewsAssigned}{' '}
                                                    évaluation
                                                    {submission.reviewsAssigned >
                                                    1
                                                        ? 's'
                                                        : ''}
                                                </span>
                                            )}
                                            {submission.averageScore !==
                                                null && (
                                                <span>
                                                    Moyenne{' '}
                                                    {submission.averageScore.toLocaleString(
                                                        'fr',
                                                    )}
                                                    /5
                                                </span>
                                            )}
                                            {submission.hasFinal && (
                                                <span className="inline-flex items-center gap-1">
                                                    <FileCheck2
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    Version finale
                                                </span>
                                            )}
                                            {submission.submittedAt && (
                                                <span>
                                                    Soumis le{' '}
                                                    {formatAdminDay(
                                                        submission.submittedAt.slice(
                                                            0,
                                                            10,
                                                        ),
                                                        {
                                                            day: 'numeric',
                                                            month: 'short',
                                                        },
                                                    )}
                                                </span>
                                            )}
                                        </span>
                                    </span>
                                    <ChevronRight
                                        className="size-5 shrink-0 text-muted-foreground"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}
