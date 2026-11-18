import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Download,
    EyeOff,
    Lock,
    X,
} from 'lucide-react';
import { useState } from 'react';
import ReviewersController from '@/actions/App/Http/Controllers/Admin/Editor/ReviewersController';
import SubmissionsController from '@/actions/App/Http/Controllers/Admin/Editor/SubmissionsController';
import { Field, selectClassName } from '@/components/admin/field';
import {
    recommendationLabels,
    scoreLabels,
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
import { formatAdminDay } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';
import type { AdminPaper, AdminReview, ReviewMode } from '@/types/submissions';

type Candidate = {
    id: number;
    name: string;
    email: string;
    load: number;
    conflict: boolean;
};

function ReviewCard({
    review,
    onRemove,
}: {
    review: AdminReview;
    onRemove?: () => void;
}) {
    const late = !review.submittedAt && daysUntil(review.dueOn) < 0;

    return (
        <li className="grid gap-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-start gap-x-4 gap-y-1">
                <div className="min-w-0 flex-1">
                    <p className="font-medium">{review.reviewer.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                        {review.reviewer.email}
                    </p>
                </div>
                {review.submittedAt ? (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="rounded-full bg-muted px-2.5 py-0.5 font-medium">
                            {review.score}/5 · {scoreLabels[review.score ?? 0]}
                        </span>
                        {review.recommendation && (
                            <span
                                className={cn(
                                    'rounded-full px-2.5 py-0.5 font-medium',
                                    review.recommendation === 'accept'
                                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                                        : 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
                                )}
                            >
                                {recommendationLabels[review.recommendation]}
                            </span>
                        )}
                    </div>
                ) : (
                    <p
                        className={cn(
                            'text-sm',
                            late
                                ? 'font-medium text-rose-700 dark:text-rose-400'
                                : 'text-muted-foreground',
                        )}
                    >
                        {late ? 'En retard' : 'En attente'} · avant le{' '}
                        {formatAdminDay(review.dueOn)}
                    </p>
                )}
                {onRemove && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={onRemove}
                        aria-label={`Retirer ${review.reviewer.name}`}
                    >
                        <X className="size-4" aria-hidden="true" />
                    </Button>
                )}
            </div>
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
                    SubmissionsController.assign.url({
                        conference: editor.id,
                        submission: paper.id,
                    }),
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
                                : ` (${candidate.load} article${candidate.load > 1 ? 's' : ''})`}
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
        </form>
    );
}

function DecisionForm({
    editor,
    paper,
}: {
    editor: EditorSummary;
    paper: AdminPaper;
}) {
    const form = useForm<{
        decision: 'accepted' | 'rejected' | '';
        message: string;
    }>({
        decision: '',
        message: '',
    });
    const [confirming, setConfirming] = useState(false);
    const done = paper.reviews.filter((review) => review.submittedAt).length;

    return (
        <form
            className="grid gap-4"
            onSubmit={(event) => {
                event.preventDefault();
                setConfirming(true);
            }}
        >
            {done < 2 && (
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
                    {(['accepted', 'rejected'] as const).map((decision) => (
                        <label
                            key={decision}
                            className={cn(
                                'flex h-10 cursor-pointer items-center rounded-md border px-4 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                                form.data.decision === decision
                                    ? decision === 'accepted'
                                        ? 'border-emerald-700 bg-emerald-700 text-white'
                                        : 'border-rose-700 bg-rose-700 text-white'
                                    : 'hover:bg-muted',
                            )}
                        >
                            <input
                                type="radio"
                                name="decision"
                                className="sr-only"
                                checked={form.data.decision === decision}
                                onChange={() =>
                                    form.setData('decision', decision)
                                }
                            />
                            {decision === 'accepted' ? 'Accepter' : 'Refuser'}
                        </label>
                    ))}
                </div>
                {form.errors.decision && (
                    <p className="text-sm text-destructive">
                        {form.errors.decision}
                    </p>
                )}
            </fieldset>
            <Field
                id="message"
                label="Message aux auteurs"
                optional
                hint="Joint à l’e-mail de décision, avec les évaluations (sans les noms des évaluateurs ni les commentaires confidentiels)."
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
                disabled={!form.data.decision}
            >
                Enregistrer la décision
            </Button>

            <Dialog open={confirming} onOpenChange={setConfirming}>
                <DialogContent>
                    <DialogTitle>
                        {form.data.decision === 'accepted'
                            ? 'Accepter cet article ?'
                            : 'Refuser cet article ?'}
                    </DialogTitle>
                    <DialogDescription>
                        L’auteur sera prévenu par e-mail et verra les
                        évaluations. La décision ne pourra pas être modifiée.
                    </DialogDescription>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline">Annuler</Button>
                        </DialogClose>
                        <Button
                            disabled={form.processing}
                            onClick={() =>
                                form.post(
                                    SubmissionsController.decide.url({
                                        conference: editor.id,
                                        submission: paper.id,
                                    }),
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

export default function SubmissionPage({
    editor,
    submission: paper,
    candidates,
    defaultDueOn,
    reviewMode,
}: {
    editor: EditorSummary;
    submission: AdminPaper;
    candidates: Candidate[];
    defaultDueOn: string;
    reviewMode: ReviewMode;
}) {
    const open =
        paper.status === 'submitted' || paper.status === 'under_review';
    const decided = paper.status === 'accepted' || paper.status === 'rejected';

    return (
        <>
            <Head title={`Article n° ${paper.number} - ${editor.acronym}`} />
            <div className="grid gap-8">
                <div className="grid gap-2">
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
                    </p>
                    <h2 className="text-xl font-semibold">{paper.title}</h2>
                </div>

                <section
                    aria-labelledby="paper-info"
                    className="grid gap-4 rounded-lg border p-5"
                >
                    <h3 id="paper-info" className="sr-only">
                        L’article
                    </h3>
                    <dl className="grid gap-3 text-sm sm:grid-cols-[9rem_1fr]">
                        <dt className="text-muted-foreground">Auteurs</dt>
                        <dd>
                            <ul className="grid gap-1">
                                {paper.authors.map((author) => (
                                    <li key={author.email}>
                                        {author.name}{' '}
                                        <span className="text-muted-foreground">
                                            · {author.email}
                                            {author.affiliation &&
                                                ` · ${author.affiliation}`}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </dd>
                        <dt className="text-muted-foreground">Soumis par</dt>
                        <dd>
                            {paper.submitter.name} ({paper.submitter.email})
                            {paper.submittedAt &&
                                `, le ${formatAdminDay(paper.submittedAt.slice(0, 10))}`}
                        </dd>
                        {paper.topic && (
                            <>
                                <dt className="text-muted-foreground">Thème</dt>
                                <dd>{paper.topic}</dd>
                            </>
                        )}
                        {paper.keywords && (
                            <>
                                <dt className="text-muted-foreground">
                                    Mots-clés
                                </dt>
                                <dd>{paper.keywords}</dd>
                            </>
                        )}
                    </dl>
                    <div>
                        <h4 className="text-sm font-medium">Résumé</h4>
                        <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">
                            {paper.abstract}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" asChild>
                            <a href={paper.paperUrl}>
                                <Download
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Article (PDF)
                            </a>
                        </Button>
                        {paper.finalUrl && (
                            <Button variant="outline" asChild>
                                <a href={paper.finalUrl}>
                                    <Download
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Version finale
                                </a>
                            </Button>
                        )}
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
                    {paper.reviews.length > 0 && (
                        <ul className="grid gap-3">
                            {paper.reviews.map((review) => (
                                <ReviewCard
                                    key={review.id}
                                    review={review}
                                    onRemove={
                                        open && !review.submittedAt
                                            ? () =>
                                                  router.delete(
                                                      SubmissionsController.unassign.url(
                                                          {
                                                              conference:
                                                                  editor.id,
                                                              submission:
                                                                  paper.id,
                                                              review: review.id,
                                                          },
                                                      ),
                                                      { preserveScroll: true },
                                                  )
                                            : undefined
                                    }
                                />
                            ))}
                        </ul>
                    )}
                    {open && (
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
                    ) : decided ? (
                        <div className="grid gap-2">
                            <p className="flex flex-wrap items-center gap-2">
                                <SubmissionStatusBadge status={paper.status} />
                                {paper.decidedAt &&
                                    `le ${formatAdminDay(paper.decidedAt.slice(0, 10))}`}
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
            </div>
        </>
    );
}
