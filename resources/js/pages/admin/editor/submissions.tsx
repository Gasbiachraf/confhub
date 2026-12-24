import { Head, Link, router } from '@inertiajs/react';
import {
    ChevronRight,
    Copy,
    Download,
    FileCheck2,
    Plus,
    Search,
} from 'lucide-react';
import { useState } from 'react';
import SubmissionsController from '@/actions/App/Http/Controllers/Admin/Editor/SubmissionsController';
import { selectClassName } from '@/components/admin/field';
import {
    statusLabels,
    SubmissionStatusBadge,
} from '@/components/submission-status';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatAdminDay } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';
import type { AdminPaperRow, SubmissionStatus } from '@/types/submissions';

type Filters = {
    q: string;
    status: SubmissionStatus | null;
    topic: number | null;
    tag: string | null;
    session: number | null;
};

type Option = { id: number; name: string };

const statuses: (SubmissionStatus | null)[] = [
    null,
    'submitted',
    'under_review',
    'revision_requested',
    'accepted',
    'rejected',
    'withdrawn',
];

/** Only the filters in use, so that addresses stay short. */
function toQuery(filters: Filters): Record<string, string> {
    return Object.fromEntries(
        Object.entries(filters)
            .filter(([, value]) => value !== null && value !== '')
            .map(([key, value]) => [key, String(value)]),
    );
}

function FilterSelect({
    label,
    all,
    value,
    options,
    onChange,
}: {
    label: string;
    all: string;
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
}) {
    return options.length === 0 ? null : (
        <select
            aria-label={label}
            className={cn(selectClassName, 'w-auto max-w-56')}
            value={value}
            onChange={(event) => onChange(event.target.value)}
        >
            <option value="">{all}</option>
            {options.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
            ))}
        </select>
    );
}

function PaperRow({
    submission,
    editor,
}: {
    submission: AdminPaperRow;
    editor: EditorSummary;
}) {
    return (
        <li>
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
                        {submission.topic && ` · ${submission.topic}`}
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        <SubmissionStatusBadge status={submission.status} />
                        {submission.round > 1 && (
                            <span>Tour {submission.round}</span>
                        )}
                        {!submission.hasPaper && <span>Résumé seul</span>}
                        {submission.copyOf.length > 0 && (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                                <Copy className="size-4" aria-hidden="true" />
                                Même titre que n°{' '}
                                {submission.copyOf.join(', n° ')}
                            </span>
                        )}
                        {submission.reviewsAssigned > 0 && (
                            <span>
                                {submission.reviewsDone}/
                                {submission.reviewsAssigned} évaluation
                                {submission.reviewsAssigned > 1 ? 's' : ''}
                            </span>
                        )}
                        {submission.averageScore !== null && (
                            <span>
                                Moyenne{' '}
                                {submission.averageScore.toLocaleString('fr')}/5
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
                                    submission.submittedAt.slice(0, 10),
                                    { day: 'numeric', month: 'short' },
                                )}
                            </span>
                        )}
                        {submission.tags.map((tag) => (
                            <span
                                key={tag}
                                className="rounded-full border px-2 text-xs"
                            >
                                {tag}
                            </span>
                        ))}
                    </span>
                </span>
                <ChevronRight
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                />
            </Link>
        </li>
    );
}

export default function Submissions({
    editor,
    submissions,
    counts,
    filters,
    topics,
    specialSessions,
    tags,
}: {
    editor: EditorSummary;
    submissions: AdminPaperRow[];
    counts: Partial<Record<SubmissionStatus, number>>;
    filters: Filters;
    topics: Option[];
    specialSessions: Option[];
    tags: string[];
}) {
    const [search, setSearch] = useState(filters.q);
    const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
    const filtering = Object.keys(toQuery(filters)).length > 0;

    const apply = (patch: Partial<Filters>) =>
        router.get(
            SubmissionsController.index.url(editor.id),
            toQuery({ ...filters, q: search, ...patch }),
            { preserveScroll: true, preserveState: true },
        );

    const choices = (options: Option[]) =>
        options.map((option) => ({
            value: String(option.id),
            label: option.name,
        }));

    return (
        <>
            <Head title={`Soumissions - ${editor.acronym}`} />
            <div className="grid grid-cols-1 gap-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-semibold">Soumissions</h2>
                        <p className="mt-1 text-muted-foreground">
                            Confiez chaque article à 2 ou 3 évaluateurs, puis
                            prenez la décision au vu des évaluations.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {total > 0 && (
                            <Button variant="outline" asChild>
                                <a
                                    href={SubmissionsController.exportMethod.url(
                                        editor.id,
                                        { query: toQuery(filters) },
                                    )}
                                >
                                    <Download
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Exporter
                                    {filtering && ` (${submissions.length})`}
                                </a>
                            </Button>
                        )}
                        <Button variant="outline" asChild>
                            <Link
                                href={SubmissionsController.create.url(
                                    editor.id,
                                )}
                            >
                                <Plus className="size-4" aria-hidden="true" />
                                Ajouter
                            </Link>
                        </Button>
                    </div>
                </div>

                {total > 0 && (
                    <div className="grid grid-cols-1 gap-3">
                        <nav aria-label="Filtrer par statut">
                            <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
                                {statuses.map((status) => {
                                    const current = status === filters.status;

                                    return (
                                        <li
                                            key={status ?? 'all'}
                                            className="shrink-0"
                                        >
                                            <Link
                                                href={SubmissionsController.index.url(
                                                    editor.id,
                                                    {
                                                        query: toQuery({
                                                            ...filters,
                                                            status,
                                                        }),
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
                                                {status
                                                    ? statusLabels[status]
                                                    : 'Tous'}
                                                <span className="tabular-nums opacity-70">
                                                    {status
                                                        ? (counts[status] ?? 0)
                                                        : total}
                                                </span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </nav>
                        <div className="flex flex-wrap gap-2">
                            <form
                                role="search"
                                className="flex min-w-60 flex-1 gap-2"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    apply({});
                                }}
                            >
                                <Input
                                    type="search"
                                    aria-label="Chercher un article"
                                    placeholder="Titre, auteur, mot-clé ou #numéro"
                                    value={search}
                                    onChange={(event) =>
                                        setSearch(event.target.value)
                                    }
                                />
                                <Button
                                    type="submit"
                                    variant="outline"
                                    size="icon"
                                    aria-label="Chercher"
                                >
                                    <Search
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </Button>
                            </form>
                            <FilterSelect
                                label="Thème"
                                all="Tous les thèmes"
                                value={String(filters.topic ?? '')}
                                options={choices(topics)}
                                onChange={(topic) =>
                                    apply({ topic: Number(topic) || null })
                                }
                            />
                            <FilterSelect
                                label="Session spéciale"
                                all="Toutes les sessions"
                                value={String(filters.session ?? '')}
                                options={choices(specialSessions)}
                                onChange={(session) =>
                                    apply({ session: Number(session) || null })
                                }
                            />
                            <FilterSelect
                                label="Étiquette"
                                all="Toutes les étiquettes"
                                value={filters.tag ?? ''}
                                options={tags.map((tag) => ({
                                    value: tag,
                                    label: tag,
                                }))}
                                onChange={(tag) => apply({ tag: tag || null })}
                            />
                        </div>
                    </div>
                )}

                {submissions.length === 0 ? (
                    <div className="grid justify-items-start gap-3 rounded-lg border border-dashed p-6 text-muted-foreground">
                        <p>
                            {total === 0
                                ? editor.published
                                    ? 'Aucun article pour l’instant. Les auteurs soumettent depuis le site de la conférence.'
                                    : 'Aucun article. Publiez le site pour ouvrir l’appel à communications.'
                                : 'Aucun article ne correspond à ces filtres.'}
                        </p>
                        {filtering && (
                            <Button variant="outline" size="sm" asChild>
                                <Link
                                    href={SubmissionsController.index.url(
                                        editor.id,
                                    )}
                                    onClick={() => setSearch('')}
                                >
                                    Effacer les filtres
                                </Link>
                            </Button>
                        )}
                    </div>
                ) : (
                    <ul className="divide-y rounded-lg border">
                        {submissions.map((submission) => (
                            <PaperRow
                                key={submission.id}
                                submission={submission}
                                editor={editor}
                            />
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}
