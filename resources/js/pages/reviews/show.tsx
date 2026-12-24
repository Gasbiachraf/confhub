import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Download, EyeOff, Paperclip } from 'lucide-react';
import { useState } from 'react';
import ReviewController from '@/actions/App/Http/Controllers/Reviews/ReviewController';
import { Field } from '@/components/admin/field';
import {
    confidenceLabels,
    criterionLabels,
    recommendationLabels,
    scoreLabels,
    SubmissionStatusBadge,
} from '@/components/submission-status';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { formatAdminDay, pageCount } from '@/lib/admin';
import { cn } from '@/lib/utils';
import { index as reviewsIndex } from '@/routes/reviews';
import type {
    CriteriaScores,
    Criterion,
    OwnReview,
    Recommendation,
    ReviewerPaper,
} from '@/types/submissions';

type ReviewForm = {
    criteria: CriteriaScores;
    confidence: number | null;
    recommendation: Recommendation | null;
    comments: string;
    confidential_comments: string;
};

/** Large radio cards: easy to hit on a phone, readable at a glance. */
function Choices<T extends string | number>({
    name,
    legend,
    value,
    options,
    onChange,
    error,
    disabled,
}: {
    name: string;
    legend: string;
    value: T | null;
    options: { value: T; label: string; detail?: string }[];
    onChange: (value: T) => void;
    error?: string;
    disabled?: boolean;
}) {
    return (
        <fieldset
            className="grid gap-2"
            aria-describedby={error ? `${name}-error` : undefined}
        >
            <legend className="mb-1 text-sm font-medium">{legend}</legend>
            <div className="flex flex-wrap gap-2">
                {options.map((option) => (
                    <label
                        key={option.value}
                        className={cn(
                            'flex min-h-11 min-w-20 cursor-pointer flex-col items-center justify-center rounded-md border px-3 py-1.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                            value === option.value
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'hover:bg-muted',
                            disabled && 'cursor-not-allowed opacity-60',
                        )}
                    >
                        <input
                            type="radio"
                            name={name}
                            className="sr-only"
                            checked={value === option.value}
                            disabled={disabled}
                            onChange={() => onChange(option.value)}
                        />
                        <span className="font-semibold">{option.label}</span>
                        {option.detail && (
                            <span className="text-xs opacity-80">
                                {option.detail}
                            </span>
                        )}
                    </label>
                ))}
            </div>
            {error && (
                <p id={`${name}-error`} className="text-sm text-destructive">
                    {error}
                </p>
            )}
        </fieldset>
    );
}

/** For a reviewer who cannot do it: the committee is told at once. */
function DeclineForm({ reviewId }: { reviewId: number }) {
    const [open, setOpen] = useState(false);
    const form = useForm({ reason: '' });

    if (!open) {
        return (
            <Button
                type="button"
                variant="outline"
                className="w-fit"
                onClick={() => setOpen(true)}
            >
                Je ne peux pas évaluer cet article
            </Button>
        );
    }

    return (
        <form
            noValidate
            className="grid gap-4 rounded-lg border p-5"
            onSubmit={(event) => {
                event.preventDefault();
                form.post(ReviewController.decline.url(reviewId));
            }}
        >
            <Field
                id="reason"
                label="Pourquoi ne pouvez-vous pas l’évaluer ?"
                hint="Conflit d’intérêts, sujet trop éloigné, manque de temps… Seul le comité lira votre réponse."
                error={form.errors.reason}
            >
                <Textarea
                    id="reason"
                    rows={3}
                    autoFocus
                    value={form.data.reason}
                    aria-describedby="reason-hint"
                    onChange={(event) =>
                        form.setData('reason', event.target.value)
                    }
                />
            </Field>
            <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={form.processing}>
                    Décliner l’évaluation
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setOpen(false)}
                >
                    Annuler
                </Button>
            </div>
        </form>
    );
}

export default function ReviewPage({
    review,
    paper,
    conference,
    canEdit,
    canDecline,
    criteria,
}: {
    review: OwnReview;
    paper: ReviewerPaper;
    conference: { acronym: string; name: string | null };
    canEdit: boolean;
    canDecline: boolean;
    criteria: Criterion[];
}) {
    const form = useForm<ReviewForm>({
        criteria: review.criteria,
        confidence: review.confidence,
        recommendation: review.recommendation,
        comments: review.comments ?? '',
        confidential_comments: review.confidentialComments ?? '',
    });
    const errors = form.errors as Record<string, string | undefined>;
    const scores = criteria
        .map((criterion) => form.data.criteria[criterion])
        .filter((score) => score !== undefined);
    const average =
        scores.length === criteria.length
            ? scores.reduce((sum, score) => sum + score, 0) / scores.length
            : null;
    const answered = paper.revisions.filter(
        (revision) => revision.submittedAt && revision.round < review.round,
    );

    return (
        <>
            <Head
                title={`Évaluation - ${conference.acronym} n° ${paper.number}`}
            />

            <div className="grid max-w-3xl gap-8 px-4 py-6 lg:px-6">
                <Link
                    href={reviewsIndex()}
                    className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Mes évaluations
                </Link>

                <header className="grid gap-2">
                    <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        {conference.acronym} · Article n° {paper.number}
                        <SubmissionStatusBadge status={paper.status} />
                        {review.round > 1 && `Tour ${review.round}`}
                    </p>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {paper.title}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {review.submittedAt
                            ? `Évaluation rendue le ${formatAdminDay(review.submittedAt.slice(0, 10))}.`
                            : `À rendre avant le ${formatAdminDay(review.dueOn)}.`}
                    </p>
                </header>

                <section
                    aria-labelledby="paper"
                    className="grid gap-4 rounded-lg border p-5"
                >
                    <h2 id="paper" className="sr-only">
                        L’article
                    </h2>
                    <dl className="grid gap-3 text-sm sm:grid-cols-[8rem_1fr]">
                        {paper.topic && (
                            <>
                                <dt className="text-muted-foreground">Thème</dt>
                                <dd>{paper.topic}</dd>
                            </>
                        )}
                        {paper.specialSession && (
                            <>
                                <dt className="text-muted-foreground">
                                    Session spéciale
                                </dt>
                                <dd>{paper.specialSession}</dd>
                            </>
                        )}
                        <dt className="text-muted-foreground">Auteurs</dt>
                        <dd>
                            {paper.authors ? (
                                paper.authors
                                    .map((author) =>
                                        author.affiliation
                                            ? `${author.name} (${author.affiliation})`
                                            : author.name,
                                    )
                                    .join(', ')
                            ) : (
                                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                    <EyeOff
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Masqués : évaluation en double aveugle
                                </span>
                            )}
                        </dd>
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
                        <h3 className="text-sm font-medium">Résumé</h3>
                        <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">
                            {paper.abstract}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {paper.paperUrl && (
                            <Button variant="outline" asChild>
                                <a href={paper.paperUrl}>
                                    <Download
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    Lire l’article (PDF
                                    {paper.pages !== null &&
                                        `, ${pageCount(paper.pages)}`}
                                    )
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

                {answered.map((revision) => (
                    <section
                        key={revision.round}
                        aria-labelledby={`revision-${revision.round}`}
                        className="grid gap-2 rounded-lg border-s-4 border-primary bg-muted/50 p-5"
                    >
                        <h2
                            id={`revision-${revision.round}`}
                            className="font-semibold"
                        >
                            Ce que les auteurs ont changé
                        </h2>
                        <p className="text-sm whitespace-pre-line">
                            {revision.response}
                        </p>
                        {revision.previousUrl && (
                            <a
                                href={revision.previousUrl}
                                className="w-fit text-sm font-medium underline underline-offset-4"
                            >
                                Version précédente (PDF)
                            </a>
                        )}
                    </section>
                ))}

                {canDecline && <DeclineForm reviewId={review.id} />}

                <form
                    className="grid gap-6"
                    noValidate
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.put(ReviewController.update.url(review.id), {
                            preserveScroll: true,
                        });
                    }}
                >
                    <h2 className="text-lg font-semibold">Votre évaluation</h2>
                    {!canEdit && (
                        <p className="rounded-lg bg-muted p-4 text-sm">
                            Ce tour est terminé : l’évaluation ne peut plus être
                            modifiée.
                        </p>
                    )}

                    {criteria.map((criterion) => (
                        <Choices
                            key={criterion}
                            name={`criterion-${criterion}`}
                            legend={criterionLabels[criterion]}
                            value={form.data.criteria[criterion] ?? null}
                            disabled={!canEdit}
                            error={errors[`criteria.${criterion}`]}
                            onChange={(score) =>
                                form.setData('criteria', {
                                    ...form.data.criteria,
                                    [criterion]: score,
                                })
                            }
                            options={[1, 2, 3, 4, 5].map((score) => ({
                                value: score,
                                label: String(score),
                                detail: scoreLabels[score],
                            }))}
                        />
                    ))}
                    <p className="text-sm" aria-live="polite">
                        Note globale :{' '}
                        <strong>
                            {average === null
                                ? 'notez les quatre critères'
                                : `${average.toLocaleString('fr', { maximumFractionDigits: 1 })}/5`}
                        </strong>
                    </p>

                    <Choices
                        name="confidence"
                        legend="Votre connaissance du sujet"
                        value={form.data.confidence}
                        disabled={!canEdit}
                        error={errors.confidence}
                        onChange={(confidence) =>
                            form.setData('confidence', confidence)
                        }
                        options={[1, 2, 3, 4, 5].map((level) => ({
                            value: level,
                            label: String(level),
                            detail: confidenceLabels[level],
                        }))}
                    />

                    <Choices
                        name="recommendation"
                        legend="Recommandation"
                        value={form.data.recommendation}
                        disabled={!canEdit}
                        error={form.errors.recommendation}
                        onChange={(recommendation) =>
                            form.setData('recommendation', recommendation)
                        }
                        options={(
                            [
                                'accept',
                                'minor_revision',
                                'major_revision',
                                'reject',
                            ] as const
                        ).map((value) => ({
                            value,
                            label: recommendationLabels[value],
                        }))}
                    />

                    <Field
                        id="comments"
                        label="Commentaires pour les auteurs"
                        hint="Argumentez votre avis : points forts, faiblesses, corrections attendues. Les auteurs les liront, sans votre nom."
                        error={form.errors.comments}
                    >
                        <Textarea
                            id="comments"
                            rows={10}
                            value={form.data.comments}
                            disabled={!canEdit}
                            aria-invalid={
                                form.errors.comments ? true : undefined
                            }
                            aria-describedby="comments-hint"
                            onChange={(event) =>
                                form.setData('comments', event.target.value)
                            }
                        />
                    </Field>

                    <Field
                        id="confidential"
                        label="Commentaires confidentiels pour le comité"
                        optional
                        hint="Jamais montrés aux auteurs."
                        error={form.errors.confidential_comments}
                    >
                        <Textarea
                            id="confidential"
                            rows={4}
                            value={form.data.confidential_comments}
                            disabled={!canEdit}
                            aria-describedby="confidential-hint"
                            onChange={(event) =>
                                form.setData(
                                    'confidential_comments',
                                    event.target.value,
                                )
                            }
                        />
                    </Field>

                    {canEdit && (
                        <Button
                            type="submit"
                            className="w-full sm:w-fit"
                            disabled={form.processing}
                        >
                            {review.submittedAt
                                ? 'Mettre à jour l’évaluation'
                                : 'Envoyer l’évaluation'}
                        </Button>
                    )}
                </form>
            </div>
        </>
    );
}

ReviewPage.layout = {
    breadcrumbs: [{ title: 'Mes évaluations', href: reviewsIndex() }],
};
