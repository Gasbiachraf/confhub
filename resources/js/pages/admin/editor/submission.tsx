import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    BellRing,
    Download,
    EyeOff,
    Lock,
    Paperclip,
    X,
} from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import AssignmentsController from '@/actions/App/Http/Controllers/Admin/Editor/AssignmentsController';
import DecisionsController from '@/actions/App/Http/Controllers/Admin/Editor/DecisionsController';
import ReviewersController from '@/actions/App/Http/Controllers/Admin/Editor/ReviewersController';
import SubmissionsController from '@/actions/App/Http/Controllers/Admin/Editor/SubmissionsController';
import { Field, selectClassName, TextField } from '@/components/admin/field';
import { registrationLabels } from '@/components/admin/registration-labels';
import {
    confidenceLabels,
    criterionLabels,
    presentationLabels,
    recommendationLabels,
    statusLabels,
    SubmissionStatusBadge,
} from '@/components/submission-status';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { daysUntil } from '@/lib/conference';
import { formatAdminDay, pageCount } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';
import type {
    AdminPaper,
    AdminReview,
    Criterion,
    PaperRevision,
    Recommendation,
    ReviewMode,
} from '@/types/submissions';

type Candidate = {
    id: number;
    name: string;
    email: string;
    affiliation: string | null;
    load: number;
    /** An author of the paper: cannot review it. */
    conflict: boolean;
    sameInstitution: boolean;
    /** Subjects the paper and the reviewer share. */
    matches: string[];
};

type Decision = 'accepted' | 'minor' | 'major' | 'rejected';

const day = (iso: string) => formatAdminDay(iso.slice(0, 10));

/** Ids the routes of one paper take. */
const route = (editor: EditorSummary, paper: AdminPaper) => ({
    conference: editor.id,
    submission: paper.id,
});

const recommendationTones: Record<Recommendation, string> = {
    accept: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
    minor_revision:
        'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
    major_revision:
        'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
    reject: 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
};

function ReviewCard({
    review,
    editor,
    paper,
    open,
}: {
    review: AdminReview;
    editor: EditorSummary;
    paper: AdminPaper;
    /** The committee is still working on this review's round. */
    open: boolean;
}) {
    const [moving, setMoving] = useState(false);
    const form = useForm({ due_on: review.dueOn });
    const late = daysUntil(review.dueOn) < 0;
    const pending = !review.submittedAt && !review.declinedAt;
    const ids = { ...route(editor, paper), review: review.id };

    return (
        <li className="grid gap-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
                <div className="min-w-0 flex-1">
                    <p className="font-medium">{review.reviewer.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                        {review.reviewer.email}
                    </p>
                </div>
                {review.submittedAt && (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium">
                            {review.score?.toLocaleString('fr')}/5
                        </span>
                        {review.recommendation && (
                            <span
                                className={cn(
                                    'rounded-full px-2.5 py-0.5 font-medium',
                                    recommendationTones[review.recommendation],
                                )}
                            >
                                {recommendationLabels[review.recommendation]}
                            </span>
                        )}
                    </div>
                )}
                {review.declinedAt && (
                    <p className="text-sm text-muted-foreground">
                        A décliné le {day(review.declinedAt)}
                    </p>
                )}
                {pending && (
                    <p
                        className={cn(
                            'text-sm',
                            late
                                ? 'font-medium text-rose-700 dark:text-rose-400'
                                : 'text-muted-foreground',
                        )}
                    >
                        {late ? 'En retard' : 'En attente'} · avant le{' '}
                        {day(review.dueOn)}
                    </p>
                )}
                {open && !review.submittedAt && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                            router.delete(
                                AssignmentsController.destroy.url(ids),
                                { preserveScroll: true },
                            )
                        }
                        aria-label={`Retirer ${review.reviewer.name}`}
                    >
                        <X className="size-4" aria-hidden="true" />
                    </Button>
                )}
            </div>

            {open && pending && !moving && (
                <div className="flex flex-wrap gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            router.post(
                                AssignmentsController.remind.url(ids),
                                {},
                                { preserveScroll: true },
                            )
                        }
                    >
                        <BellRing className="size-4" aria-hidden="true" />
                        Relancer
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setMoving(true)}
                    >
                        Changer la date
                    </Button>
                </div>
            )}
            {moving && (
                <form
                    noValidate
                    className="flex flex-wrap items-end gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.put(AssignmentsController.update.url(ids), {
                            preserveScroll: true,
                            onSuccess: () => setMoving(false),
                        });
                    }}
                >
                    <TextField
                        id={`due-${review.id}`}
                        label="À rendre avant le"
                        type="date"
                        value={form.data.due_on}
                        error={form.errors.due_on}
                        onChange={(event) =>
                            form.setData('due_on', event.target.value)
                        }
                    />
                    <Button type="submit" disabled={form.processing}>
                        Enregistrer
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setMoving(false)}
                    >
                        Annuler
                    </Button>
                </form>
            )}

            {review.declineReason && (
                <p className="text-sm whitespace-pre-line">
                    {review.declineReason}
                </p>
            )}
            {review.submittedAt && (
                <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                    {Object.entries(review.criteria ?? {}).map(
                        ([criterion, score]) => (
                            <div key={criterion} className="flex gap-1.5">
                                <dt>
                                    {criterionLabels[criterion as Criterion]}
                                </dt>
                                <dd className="font-medium text-foreground">
                                    {score}/5
                                </dd>
                            </div>
                        ),
                    )}
                    {review.confidence !== null && (
                        <div className="flex gap-1.5">
                            <dt>Confiance</dt>
                            <dd className="font-medium text-foreground">
                                {confidenceLabels[review.confidence]}
                            </dd>
                        </div>
                    )}
                </dl>
            )}
            {review.comments && (
                <p className="text-sm whitespace-pre-line">{review.comments}</p>
            )}
            {review.confidentialComments && (
                <div className="rounded-md bg-muted p-3 text-sm">
                    <p className="flex items-center gap-1.5 font-medium">
                        <Lock className="size-3.5" aria-hidden="true" />
                        Pour le comité uniquement
                    </p>
                    <p className="mt-1 whitespace-pre-line">
                        {review.confidentialComments}
                    </p>
                </div>
            )}
        </li>
    );
}

function AssignForm({
    editor,
    paper,
    candidates,
    defaultDueOn,
}: {
    editor: EditorSummary;
    paper: AdminPaper;
    candidates: Candidate[];
    defaultDueOn: string;
}) {
    const form = useForm({ user_id: '', due_on: defaultDueOn });
    const chosen = candidates.find(
        (candidate) => String(candidate.id) === form.data.user_id,
    );

    if (candidates.length === 0) {
        return (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                {paper.reviews.length === 0
                    ? 'Le comité de lecture est vide. '
                    : 'Tous les membres du comité évaluent déjà cet article. '}
                <Link
                    href={ReviewersController.edit.url(editor.id)}
                    className="font-medium text-foreground underline underline-offset-4"
                >
                    Inviter des évaluateurs
                </Link>
            </p>
        );
    }

    return (
        <form
            className="grid gap-4 rounded-lg bg-muted/50 p-4 sm:grid-cols-[1fr_11rem_auto] sm:items-end"
            onSubmit={(event) => {
                event.preventDefault();
                form.post(
                    AssignmentsController.store.url(route(editor, paper)),
                    {
                        preserveScroll: true,
                        onSuccess: () => form.reset('user_id'),
                    },
                );
            }}
        >
            <Field id="reviewer" label="Évaluateur" error={form.errors.user_id}>
                <select
                    id="reviewer"
                    className={selectClassName}
                    value={form.data.user_id}
                    aria-invalid={form.errors.user_id ? true : undefined}
                    onChange={(event) =>
                        form.setData('user_id', event.target.value)
                    }
                >
                    <option value="" disabled>
                        Choisir dans le comité
                    </option>
                    {candidates.map((candidate) => (
                        <option
                            key={candidate.id}
                            value={candidate.id}
                            disabled={candidate.conflict}
                        >
                            {candidate.name}
                            {candidate.conflict
                                ? ' (auteur de l’article)'
                                : ` (${[
                                      `${candidate.load} article${candidate.load > 1 ? 's' : ''}`,
                                      candidate.matches.length > 0 &&
                                          `expert : ${candidate.matches.join(', ')}`,
                                      candidate.sameInstitution &&
                                          'même établissement',
                                  ]
                                      .filter(Boolean)
                                      .join(' · ')})`}
                        </option>
                    ))}
                </select>
            </Field>
            <Field
                id="due-on"
                label="À rendre avant le"
                error={form.errors.due_on}
            >
                <Input
                    id="due-on"
                    type="date"
                    value={form.data.due_on}
                    onChange={(event) =>
                        form.setData('due_on', event.target.value)
                    }
                />
            </Field>
            <Button
                type="submit"
                disabled={!form.data.user_id || form.processing}
            >
                Assigner
            </Button>
            {chosen?.sameInstitution && (
                <p className="flex items-start gap-2 text-sm sm:col-span-3">
                    <AlertTriangle
                        className="mt-0.5 size-4 shrink-0 text-amber-600"
                        aria-hidden="true"
                    />
                    {chosen.name} travaille dans le même établissement qu’un
                    auteur : vérifiez qu’il n’y a pas de conflit d’intérêts.
                </p>
            )}
        </form>
    );
}

const decisions: {
    value: Decision;
    label: string;
    question: string;
    detail: string;
    tone: string;
}[] = [
    {
        value: 'accepted',
        label: 'Accepter',
        question: 'Accepter cet article ?',
        detail: 'L’auteur sera prévenu par e-mail et verra les évaluations. La décision ne pourra pas être modifiée.',
        tone: 'border-emerald-700 bg-emerald-700 text-white',
    },
    {
        value: 'minor',
        label: 'Révision mineure',
        question: 'Demander une révision mineure ?',
        detail: 'L’auteur corrige son article, puis vous vérifiez vous-même les changements.',
        tone: 'border-amber-600 bg-amber-600 text-white',
    },
    {
        value: 'major',
        label: 'Révision majeure',
        question: 'Demander une révision majeure ?',
        detail: 'L’auteur reprend son article, puis les mêmes évaluateurs le relisent dans un nouveau tour.',
        tone: 'border-amber-600 bg-amber-600 text-white',
    },
    {
        value: 'rejected',
        label: 'Refuser',
        question: 'Refuser cet article ?',
        detail: 'L’auteur sera prévenu par e-mail et verra les évaluations. La décision ne pourra pas être modifiée.',
        tone: 'border-rose-700 bg-rose-700 text-white',
    },
];

function DecisionForm({
    editor,
    paper,
}: {
    editor: EditorSummary;
    paper: AdminPaper;
}) {
    const form = useForm<{
        decision: Decision | '';
        message: string;
        due_on: string;
    }>({ decision: '', message: '', due_on: '' });
    const [confirming, setConfirming] = useState(false);
    const done = paper.reviews.filter(
        (review) => review.submittedAt && review.round === paper.round,
    ).length;
    const chosen = decisions.find(
        (decision) => decision.value === form.data.decision,
    );
    const revision = chosen?.value === 'minor' || chosen?.value === 'major';

    return (
        <form
            noValidate
            className="grid gap-4"
            onSubmit={(event) => {
                event.preventDefault();
                setConfirming(true);
            }}
        >
            {done < 2 && paper.round === 1 && (
                <p className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
                    <AlertTriangle
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    {done === 0
                        ? 'Aucune évaluation rendue pour l’instant.'
                        : 'Une seule évaluation rendue.'}{' '}
                    Deux au moins sont recommandées avant de décider.
                </p>
            )}
            <fieldset className="grid gap-2">
                <legend className="mb-1 text-sm font-medium">Décision</legend>
                <div className="flex flex-wrap gap-2">
                    {decisions.map((decision) => (
                        <label
                            key={decision.value}
                            className={cn(
                                'flex h-10 cursor-pointer items-center rounded-md border px-4 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                                form.data.decision === decision.value
                                    ? decision.tone
                                    : 'hover:bg-muted',
                            )}
                        >
                            <input
                                type="radio"
                                name="decision"
                                className="sr-only"
                                checked={form.data.decision === decision.value}
                                onChange={() =>
                                    form.setData('decision', decision.value)
                                }
                            />
                            {decision.label}
                        </label>
                    ))}
                </div>
                {chosen && (
                    <p className="text-sm text-muted-foreground">
                        {chosen.detail}
                    </p>
                )}
                {form.errors.decision && (
                    <p className="text-sm text-destructive">
                        {form.errors.decision}
                    </p>
                )}
            </fieldset>
            {revision && (
                <TextField
                    id="revision-due"
                    label="Version révisée attendue avant le"
                    type="date"
                    className="sm:w-64"
                    value={form.data.due_on}
                    error={form.errors.due_on}
                    onChange={(event) =>
                        form.setData('due_on', event.target.value)
                    }
                />
            )}
            <Field
                id="message"
                label="Message aux auteurs"
                optional
                hint="Joint à l’e-mail, avec les évaluations (sans les noms des évaluateurs ni les commentaires confidentiels)."
                error={form.errors.message}
            >
                <Textarea
                    id="message"
                    rows={4}
                    value={form.data.message}
                    aria-describedby="message-hint"
                    onChange={(event) =>
                        form.setData('message', event.target.value)
                    }
                />
            </Field>
            <Button
                type="submit"
                className="w-full sm:w-fit"
                disabled={!chosen || (revision && !form.data.due_on)}
            >
                {revision ? 'Demander la révision' : 'Enregistrer la décision'}
            </Button>

            <Dialog open={confirming} onOpenChange={setConfirming}>
                <DialogContent>
                    <DialogTitle>{chosen?.question}</DialogTitle>
                    <DialogDescription>{chosen?.detail}</DialogDescription>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline">Annuler</Button>
                        </DialogClose>
                        <Button
                            disabled={form.processing}
                            onClick={() =>
                                form.post(
                                    DecisionsController.store.url(
                                        route(editor, paper),
                                    ),
                                    {
                                        preserveScroll: true,
                                        onFinish: () => setConfirming(false),
                                    },
                                )
                            }
                        >
                            Confirmer et prévenir l’auteur
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </form>
    );
}

/** While the author works on a revision: when it is due, and more time. */
function WaitingForRevision({
    editor,
    paper,
    revision,
}: {
    editor: EditorSummary;
    paper: AdminPaper;
    revision: PaperRevision;
}) {
    const form = useForm({ due_on: revision.dueOn });

    return (
        <div className="grid gap-4">
            <p>
                {revision.kind === 'minor'
                    ? 'Révision mineure demandée.'
                    : 'Révision majeure demandée.'}{' '}
                <span
                    className={
                        revision.late
                            ? 'font-medium text-rose-700 dark:text-rose-400'
                            : undefined
                    }
                >
                    {revision.late ? 'En retard, attendue' : 'Attendue'} avant
                    le {formatAdminDay(revision.dueOn)}.
                </span>
            </p>
            {revision.message && (
                <p className="text-sm whitespace-pre-line text-muted-foreground">
                    {revision.message}
                </p>
            )}
            <form
                noValidate
                className="flex flex-wrap items-end gap-3"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.put(
                        DecisionsController.extendRevision.url(
                            route(editor, paper),
                        ),
                        { preserveScroll: true },
                    );
                }}
            >
                <TextField
                    id="extend"
                    label="Donner plus de temps"
                    type="date"
                    value={form.data.due_on}
                    error={form.errors.due_on}
                    onChange={(event) =>
                        form.setData('due_on', event.target.value)
                    }
                />
                <Button
                    type="submit"
                    variant="outline"
                    disabled={!form.isDirty || form.processing}
                >
                    Changer la date
                </Button>
            </form>
        </div>
    );
}

function CopyrightCheck({
    editor,
    paper,
}: {
    editor: EditorSummary;
    paper: AdminPaper;
}) {
    const { copyright } = paper;
    const form = useForm<{ status: 'approved' | 'returned'; note: string }>({
        status: 'approved',
        note: '',
    });
    const [returning, setReturning] = useState(false);
    const url = DecisionsController.copyright.url(route(editor, paper));

    return (
        <section aria-labelledby="copyright-title" className="grid gap-4">
            <h3 id="copyright-title" className="text-lg font-semibold">
                Copyright
            </h3>
            <p className="flex flex-wrap items-center gap-3">
                {copyright.status === 'approved'
                    ? 'Formulaire validé.'
                    : copyright.status === 'returned'
                      ? `Renvoyé à l’auteur : ${copyright.note}`
                      : copyright.status === 'pending'
                        ? 'Formulaire reçu, à vérifier.'
                        : 'L’auteur n’a pas encore envoyé son formulaire.'}
                {copyright.url && (
                    <Button variant="outline" size="sm" asChild>
                        <a href={copyright.url}>
                            <Download className="size-4" aria-hidden="true" />
                            Formulaire signé
                        </a>
                    </Button>
                )}
            </p>
            {returning ? (
                <form
                    noValidate
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.transform((data) => ({
                            ...data,
                            status: 'returned',
                        }));
                        form.put(url, {
                            preserveScroll: true,
                            onSuccess: () => setReturning(false),
                        });
                    }}
                >
                    <Field
                        id="copyright-note"
                        label="Ce qui doit être corrigé"
                        error={form.errors.note ?? form.errors.status}
                    >
                        <Textarea
                            id="copyright-note"
                            rows={3}
                            value={form.data.note}
                            onChange={(event) =>
                                form.setData('note', event.target.value)
                            }
                        />
                    </Field>
                    <div className="flex gap-2">
                        <Button type="submit" disabled={form.processing}>
                            Renvoyer à l’auteur
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setReturning(false)}
                        >
                            Annuler
                        </Button>
                    </div>
                </form>
            ) : (
                <div className="flex flex-wrap gap-2">
                    {copyright.status !== 'approved' && (
                        <Button
                            variant="outline"
                            onClick={() =>
                                router.put(
                                    url,
                                    { status: 'approved' },
                                    { preserveScroll: true },
                                )
                            }
                        >
                            {copyright.url
                                ? 'Valider'
                                : 'Reçu autrement, valider'}
                        </Button>
                    )}
                    {copyright.url && copyright.status !== 'returned' && (
                        <Button
                            variant="ghost"
                            onClick={() => setReturning(true)}
                        >
                            Demander une correction
                        </Button>
                    )}
                </div>
            )}
        </section>
    );
}

/** Private labels organisers use to sort papers, such as "best paper". */
function Tags({
    editor,
    paper,
    known,
}: {
    editor: EditorSummary;
    paper: AdminPaper;
    known: string[];
}) {
    const [value, setValue] = useState('');
    const save = (tags: string[]) =>
        router.put(
            SubmissionsController.updateTags.url(route(editor, paper)),
            { tags },
            { preserveScroll: true, onSuccess: () => setValue('') },
        );
    const add = () => {
        const tag = value.trim();

        if (tag && !paper.tags.includes(tag)) {
            save([...paper.tags, tag]);
        }
    };

    return (
        <div className="flex flex-wrap items-center gap-2">
            {paper.tags.map((tag) => (
                <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border ps-3 text-sm"
                >
                    {tag}
                    <button
                        type="button"
                        className="grid size-7 place-items-center rounded-full text-muted-foreground hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        aria-label={`Retirer l’étiquette ${tag}`}
                        onClick={() =>
                            save(paper.tags.filter((other) => other !== tag))
                        }
                    >
                        <X className="size-3.5" aria-hidden="true" />
                    </button>
                </span>
            ))}
            {paper.tags.length < 10 && (
                <form
                    className="flex gap-2"
                    onSubmit={(event) => {
                        event.preventDefault();
                        add();
                    }}
                >
                    <Input
                        className="h-8 w-44"
                        aria-label="Nouvelle étiquette"
                        placeholder="Ajouter une étiquette"
                        maxLength={40}
                        list="known-tags"
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                    />
                    <datalist id="known-tags">
                        {known
                            .filter((tag) => !paper.tags.includes(tag))
                            .map((tag) => (
                                <option key={tag} value={tag} />
                            ))}
                    </datalist>
                    {value.trim() && (
                        <Button type="submit" size="sm" variant="outline">
                            Ajouter
                        </Button>
                    )}
                </form>
            )}
        </div>
    );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
    return children ? (
        <>
            <dt className="text-muted-foreground">{label}</dt>
            <dd>{children}</dd>
        </>
    ) : null;
}

export default function SubmissionPage({
    editor,
    submission: paper,
    copyOf,
    candidates,
    defaultDueOn,
    reviewMode,
    copyrightRequired,
    knownTags,
}: {
    editor: EditorSummary;
    submission: AdminPaper;
    /** Numbers of other papers with the same title. */
    copyOf: number[];
    candidates: Candidate[];
    defaultDueOn: string;
    reviewMode: ReviewMode;
    copyrightRequired: boolean;
    knownTags: string[];
}) {
    const open =
        paper.status === 'submitted' || paper.status === 'under_review';
    const decided = paper.status === 'accepted' || paper.status === 'rejected';
    const waiting =
        paper.status === 'revision_requested'
            ? paper.revisions.find((revision) => !revision.submittedAt)
            : undefined;
    const rounds = [
        ...new Set([
            ...(open ? [paper.round] : []),
            ...paper.reviews.map((review) => review.round),
        ]),
    ].sort((a, b) => b - a);

    return (
        <>
            <Head title={`Article n° ${paper.number} - ${editor.acronym}`} />
            <div className="grid gap-8">
                <div className="grid gap-3">
                    <Link
                        href={SubmissionsController.index.url(editor.id)}
                        className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        Soumissions
                    </Link>
                    <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        Article n° {paper.number}
                        <SubmissionStatusBadge status={paper.status} />
                        {paper.round > 1 && `Tour ${paper.round}`}
                    </p>
                    <h2 className="text-xl font-semibold">{paper.title}</h2>
                    <Tags editor={editor} paper={paper} known={knownTags} />
                </div>

                {copyOf.length > 0 && (
                    <p className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
                        <AlertTriangle
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Même titre que l’article n° {copyOf.join(', n° ')} : il
                        a peut-être été envoyé deux fois.
                    </p>
                )}

                <section
                    aria-labelledby="paper-info"
                    className="grid gap-4 rounded-lg border p-5"
                >
                    <h3 id="paper-info" className="sr-only">
                        L’article
                    </h3>
                    <dl className="grid gap-3 text-sm sm:grid-cols-[9rem_1fr]">
                        <Detail label="Auteurs">
                            <ul className="grid gap-1">
                                {paper.authors.map((author) => (
                                    <li key={author.email}>
                                        {author.name}{' '}
                                        <span className="text-muted-foreground">
                                            · {author.email}
                                            {author.affiliation &&
                                                ` · ${author.affiliation}`}
                                            {author.corresponding &&
                                                ' · correspondant'}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </Detail>
                        <Detail label="Soumis par">
                            {paper.submitter.name} ({paper.submitter.email})
                            {paper.submittedAt &&
                                `, le ${day(paper.submittedAt)}`}
                        </Detail>
                        <Detail label="Originalité">
                            {paper.originalityAcceptedAt
                                ? `Attestée le ${day(paper.originalityAcceptedAt)}`
                                : 'Non attestée par l’auteur'}
                        </Detail>
                        <Detail label="Thème">{paper.topic}</Detail>
                        <Detail label="Session spéciale">
                            {paper.specialSession}
                        </Detail>
                        <Detail label="Présentation">
                            {paper.presentation &&
                                `${presentationLabels[paper.presentation]}, au choix de l’auteur`}
                        </Detail>
                        <Detail label="Mots-clés">{paper.keywords}</Detail>
                        <Detail label="Inscription">
                            {paper.status === 'accepted' &&
                                (paper.registrations.length > 0
                                    ? paper.registrations
                                          .map(
                                              (registration) =>
                                                  `${registration.name} (${registrationLabels[registration.status].toLowerCase()})`,
                                          )
                                          .join(', ')
                                    : 'Aucun auteur inscrit')}
                        </Detail>
                    </dl>
                    <div>
                        <h4 className="text-sm font-medium">Résumé</h4>
                        <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">
                            {paper.abstract}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {paper.paperUrl ? (
                            <Button variant="outline" asChild>
                                <a href={paper.paperUrl}>
                                    <Download
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Article (PDF
                                    {paper.pages !== null &&
                                        `, ${pageCount(paper.pages)}`}
                                    )
                                </a>
                            </Button>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                Résumé seul : l’auteur n’a pas encore envoyé le
                                PDF.
                            </p>
                        )}
                        {paper.finalUrl && (
                            <Button variant="outline" asChild>
                                <a href={paper.finalUrl}>
                                    <Download
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Version finale
                                    {paper.finalPages !== null &&
                                        ` (${pageCount(paper.finalPages)})`}
                                </a>
                            </Button>
                        )}
                        {paper.annexes.map((annex) => (
                            <Button key={annex.id} variant="ghost" asChild>
                                <a href={annex.url}>
                                    <Paperclip
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {annex.name}
                                </a>
                            </Button>
                        ))}
                    </div>
                </section>

                <section
                    aria-labelledby="reviewers-title"
                    className="grid gap-4"
                >
                    <div>
                        <h3
                            id="reviewers-title"
                            className="text-lg font-semibold"
                        >
                            Évaluations
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                            {reviewMode === 'double_blind' && (
                                <EyeOff className="size-4" aria-hidden="true" />
                            )}
                            {reviewMode === 'double_blind'
                                ? 'Double aveugle : les évaluateurs ne voient pas les auteurs.'
                                : 'Simple aveugle : les évaluateurs voient les auteurs, pas l’inverse.'}{' '}
                            2 à 3 évaluateurs recommandés.
                        </p>
                    </div>
                    {rounds.map((round) => {
                        const reviews = paper.reviews.filter(
                            (review) => review.round === round,
                        );
                        // The revision that led to this round.
                        const revision = paper.revisions.find(
                            (item) =>
                                item.round === round - 1 && item.submittedAt,
                        );

                        return (
                            <div key={round} className="grid gap-3">
                                {paper.round > 1 && (
                                    <h4 className="font-medium text-muted-foreground">
                                        Tour {round}
                                    </h4>
                                )}
                                {revision?.response && (
                                    <div className="rounded-md border-s-4 border-primary bg-muted/50 p-4 text-sm">
                                        <p className="font-medium">
                                            Réponse de l’auteur, le{' '}
                                            {day(revision.submittedAt ?? '')}
                                        </p>
                                        <p className="mt-1 whitespace-pre-line">
                                            {revision.response}
                                        </p>
                                        {revision.previousUrl && (
                                            <a
                                                href={revision.previousUrl}
                                                className="mt-2 inline-block font-medium underline underline-offset-4"
                                            >
                                                Version précédente (PDF)
                                            </a>
                                        )}
                                    </div>
                                )}
                                {reviews.length > 0 && (
                                    <ul className="grid gap-3">
                                        {reviews.map((review) => (
                                            <ReviewCard
                                                key={review.id}
                                                review={review}
                                                editor={editor}
                                                paper={paper}
                                                open={
                                                    open &&
                                                    round === paper.round
                                                }
                                            />
                                        ))}
                                    </ul>
                                )}
                            </div>
                        );
                    })}
                    {open && paper.paperUrl && (
                        <AssignForm
                            editor={editor}
                            paper={paper}
                            candidates={candidates}
                            defaultDueOn={defaultDueOn}
                        />
                    )}
                </section>

                <section
                    aria-labelledby="decision-title"
                    className="grid gap-4 border-t pt-8"
                >
                    <h3 id="decision-title" className="text-lg font-semibold">
                        Décision
                    </h3>
                    {open ? (
                        <DecisionForm editor={editor} paper={paper} />
                    ) : waiting ? (
                        <WaitingForRevision
                            key={waiting.dueOn}
                            editor={editor}
                            paper={paper}
                            revision={waiting}
                        />
                    ) : decided ? (
                        <div className="grid gap-2">
                            <p className="flex flex-wrap items-center gap-2">
                                <SubmissionStatusBadge status={paper.status} />
                                {paper.decidedAt &&
                                    `le ${day(paper.decidedAt)}`}
                            </p>
                            {paper.decisionMessage && (
                                <p className="text-sm whitespace-pre-line text-muted-foreground">
                                    {paper.decisionMessage}
                                </p>
                            )}
                        </div>
                    ) : (
                        <p className="text-muted-foreground">
                            {statusLabels[paper.status]} par l’auteur.
                        </p>
                    )}
                </section>

                {copyrightRequired && paper.status === 'accepted' && (
                    <CopyrightCheck editor={editor} paper={paper} />
                )}
            </div>
        </>
    );
}
