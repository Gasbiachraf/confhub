import { Head, Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Check, Download } from 'lucide-react';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import { PdfPicker } from '@/components/conference/form';
import { SubmissionStatusBadge } from '@/components/submission-status';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { formatDay, readableOn, useConference, useT } from '@/lib/conference';
import type { MessageKey } from '@/lib/conference';
import { cn } from '@/lib/utils';
import type { KeyDate } from '@/types/conference';
import type { AuthorPaper } from '@/types/submissions';

/** Registered -> In review -> Decision, as the author sees it. */
function Progress({ paper }: { paper: AuthorPaper }) {
    const t = useT();
    const reached =
        paper.status === 'submitted' || paper.status === 'withdrawn'
            ? 0
            : paper.status === 'under_review'
              ? 1
              : 2;
    const steps: MessageKey[] = [
        'submission.stepRegistered',
        'submission.stepReview',
        'submission.stepDecision',
    ];

    return (
        <ol
            aria-label={t('submission.progress')}
            className="grid grid-cols-3 gap-2"
        >
            {steps.map((step, index) => {
                const done = index < reached;
                const current = index === reached;

                return (
                    <li
                        key={step}
                        aria-current={current ? 'step' : undefined}
                        className="grid gap-2"
                    >
                        <span
                            className={cn(
                                'h-1.5 rounded-full',
                                index <= reached ? 'bg-c-accent' : 'bg-c-line',
                            )}
                        />
                        <span
                            className={cn(
                                'flex items-center gap-1.5 text-sm',
                                current ? 'font-semibold' : 'text-c-muted',
                            )}
                        >
                            {done && (
                                <Check className="size-4" aria-hidden="true" />
                            )}
                            {t(step)}
                        </span>
                    </li>
                );
            })}
        </ol>
    );
}

function FinalVersion({
    paper,
    deadline,
    maxFileKb,
}: {
    paper: AuthorPaper;
    deadline: string;
    maxFileKb: number;
}) {
    const conference = useConference();
    const t = useT();
    const form = useForm<{ paper: File | null }>({ paper: null });

    return (
        <section
            aria-labelledby="final-title"
            className="grid gap-4 rounded-xl border border-c-line bg-c-surface p-5"
        >
            <h2 id="final-title" className="font-display text-xl font-bold">
                {t('submission.final')}
            </h2>
            {paper.finalSubmittedAt ? (
                <p className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span>
                        {t('submission.finalReceived', {
                            date: formatDay(
                                paper.finalSubmittedAt.slice(0, 10),
                                conference.locale,
                            ),
                        })}
                    </span>
                    {paper.finalUrl && (
                        <a
                            href={paper.finalUrl}
                            className="c-link c-focus rounded-sm"
                        >
                            {t('submission.finalDownload')}
                        </a>
                    )}
                </p>
            ) : (
                <p className="text-c-muted">
                    {t('submission.finalIntro', {
                        date: formatDay(deadline, conference.locale),
                    })}
                </p>
            )}
            <form
                className="grid gap-3"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post(
                        `${conference.path}/submissions/${paper.id}/final`,
                        {
                            forceFormData: true,
                            preserveScroll: true,
                            onSuccess: () => form.reset(),
                        },
                    );
                }}
            >
                <PdfPicker
                    id="final-paper"
                    file={form.data.paper}
                    onChange={(file) => form.setData('paper', file)}
                    chooseLabel={t('submit.fileChoose')}
                    changeLabel={t('submit.fileChange')}
                    invalid={Boolean(form.errors.paper)}
                    describedById={
                        form.errors.paper ? 'final-error' : 'final-hint'
                    }
                />
                {form.errors.paper ? (
                    <p id="final-error" className="text-sm text-c-danger">
                        {form.errors.paper}
                    </p>
                ) : (
                    <p id="final-hint" className="text-sm text-c-muted">
                        {t('submit.fileHint', {
                            size: Math.round(maxFileKb / 1024),
                        })}
                    </p>
                )}
                <button
                    type="submit"
                    className="c-button c-focus w-full sm:w-fit"
                    disabled={!form.data.paper || form.processing}
                >
                    {paper.finalSubmittedAt
                        ? t('submission.finalReplace')
                        : t('submission.finalUpload')}
                </button>
            </form>
        </section>
    );
}

export default function Submission({
    submission: paper,
    keyDates,
    canWithdraw,
    canUploadFinal,
    maxFileKb,
}: {
    submission: AuthorPaper;
    keyDates: KeyDate[];
    canWithdraw: boolean;
    canUploadFinal: boolean;
    maxFileKb: number;
}) {
    const conference = useConference();
    const t = useT();
    const [confirming, setConfirming] = useState(false);
    const dateOf = (key: KeyDate['key']) =>
        keyDates.find((date) => date.key === key)?.date ?? conference.startsOn;

    const note: Record<AuthorPaper['status'], string> = {
        submitted: t('submission.waiting'),
        under_review: t('submission.inReview', {
            date: formatDay(dateOf('notification'), conference.locale),
        }),
        accepted: t('submission.acceptedNote'),
        rejected: t('submission.rejectedNote'),
        withdrawn: t('submission.withdrawnNote'),
    };
    const decided = paper.status === 'accepted' || paper.status === 'rejected';

    return (
        <>
            <Head
                title={`${t('submissions.number', { n: paper.number })} - ${conference.acronym}`}
            />

            <div className="border-b border-c-line bg-c-surface">
                <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
                    <Link
                        href={`${conference.path}/submissions`}
                        className="c-focus inline-flex items-center gap-1.5 rounded-sm text-sm text-c-muted hover:text-c-ink"
                    >
                        <ArrowLeft
                            className="size-4 rtl:rotate-180"
                            aria-hidden="true"
                        />
                        {t('submission.back')}
                    </Link>
                    <p className="mt-6 flex flex-wrap items-center gap-2 text-c-muted">
                        {t('submissions.number', { n: paper.number })}
                        <SubmissionStatusBadge
                            status={paper.status}
                            label={t(`status.${paper.status}`)}
                        />
                    </p>
                    <h1 className="mt-2 font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
                        {paper.title}
                    </h1>
                </div>
            </div>

            <div className="mx-auto grid max-w-3xl gap-8 px-4 py-10 sm:px-6">
                {paper.status !== 'withdrawn' && <Progress paper={paper} />}

                <p
                    className={cn(
                        'rounded-xl p-4 text-lg',
                        paper.status === 'accepted'
                            ? 'bg-c-accent text-c-on-accent'
                            : 'border border-c-line bg-c-surface',
                    )}
                >
                    {note[paper.status]}
                </p>

                {canUploadFinal && (
                    <>
                        <FinalVersion
                            paper={paper}
                            deadline={dateOf('finalVersion')}
                            maxFileKb={maxFileKb}
                        />
                        <Link
                            href={`${conference.path}/fees`}
                            className="c-link c-focus -mt-4 w-fit rounded-sm"
                        >
                            {t('submission.feesLink')}
                        </Link>
                    </>
                )}

                {decided && (
                    <section
                        aria-labelledby="reviews-title"
                        className="grid gap-4"
                    >
                        {paper.decisionMessage && (
                            <div className="rounded-xl border-s-4 border-c-accent bg-c-surface p-5">
                                <h2 className="font-semibold">
                                    {t('submission.decisionMessage')}
                                </h2>
                                <p className="mt-2 whitespace-pre-line">
                                    {paper.decisionMessage}
                                </p>
                            </div>
                        )}
                        <h2
                            id="reviews-title"
                            className="font-display text-2xl font-bold"
                        >
                            {t('submission.reviews')}
                        </h2>
                        {paper.reviews.length === 0 ? (
                            <p className="text-c-muted">
                                {t('submission.noReviews')}
                            </p>
                        ) : (
                            paper.reviews.map((review) => (
                                <article
                                    key={review.label}
                                    className="rounded-xl border border-c-line bg-c-surface p-5"
                                >
                                    <h3 className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                                        {t('submission.review', {
                                            n: review.label,
                                        })}
                                        {review.score !== null && (
                                            <span className="rounded-full bg-c-paper px-3 py-1 text-sm font-medium">
                                                {t('submission.score', {
                                                    n: review.score,
                                                })}
                                            </span>
                                        )}
                                    </h3>
                                    <p className="mt-3 whitespace-pre-line">
                                        {review.comments}
                                    </p>
                                </article>
                            ))
                        )}
                    </section>
                )}

                <section
                    aria-labelledby="details-title"
                    className="grid gap-5 border-t border-c-line pt-8"
                >
                    <h2 id="details-title" className="sr-only">
                        {t('submission.details')}
                    </h2>
                    <dl className="grid gap-4 sm:grid-cols-[10rem_1fr]">
                        {paper.topic && (
                            <>
                                <dt className="text-c-muted">
                                    {t('submit.topic')}
                                </dt>
                                <dd>{paper.topic}</dd>
                            </>
                        )}
                        <dt className="text-c-muted">{t('submit.authors')}</dt>
                        <dd>
                            <ul>
                                {paper.authors.map((author) => (
                                    <li key={author.email}>
                                        {author.name}
                                        {author.affiliation && (
                                            <span className="text-c-muted">
                                                {' '}
                                                · {author.affiliation}
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </dd>
                        {paper.keywords && (
                            <>
                                <dt className="text-c-muted">
                                    {t('submit.keywords')}
                                </dt>
                                <dd>{paper.keywords}</dd>
                            </>
                        )}
                    </dl>
                    <div>
                        <h3 className="font-semibold">
                            {t('submission.abstract')}
                        </h3>
                        <p className="mt-2 whitespace-pre-line text-c-muted">
                            {paper.abstract}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <a
                            href={paper.paperUrl}
                            className="c-button-quiet c-focus"
                        >
                            <Download className="size-4" aria-hidden="true" />
                            {t('submission.download')}
                        </a>
                        {canWithdraw && (
                            <button
                                type="button"
                                className="c-button-quiet c-focus text-c-danger"
                                onClick={() => setConfirming(true)}
                            >
                                {t('submission.withdraw')}
                            </button>
                        )}
                    </div>
                </section>
            </div>

            <Dialog open={confirming} onOpenChange={setConfirming}>
                <DialogContent
                    dir={conference.direction}
                    // The dialog renders outside the site's root: it needs the theme again.
                    style={
                        {
                            '--c-accent': conference.accentColor,
                            '--c-on-accent': readableOn(conference.accentColor),
                        } as CSSProperties
                    }
                    className="conference-site border-c-line bg-c-surface text-c-ink"
                >
                    <DialogTitle className="text-start font-display text-xl font-bold">
                        {t('submission.withdrawTitle')}
                    </DialogTitle>
                    <DialogDescription className="text-start text-c-muted">
                        {t('submission.withdrawBody')}
                    </DialogDescription>
                    <DialogFooter className="gap-3">
                        <DialogClose asChild>
                            <button
                                type="button"
                                className="c-button-quiet c-focus"
                            >
                                {t('submission.cancel')}
                            </button>
                        </DialogClose>
                        <button
                            type="button"
                            className="c-button c-focus"
                            style={{
                                background: 'var(--c-danger)',
                                color: '#fff',
                            }}
                            onClick={() =>
                                router.post(
                                    `${conference.path}/submissions/${paper.id}/withdraw`,
                                    {},
                                    {
                                        preserveScroll: true,
                                        onFinish: () => setConfirming(false),
                                    },
                                )
                            }
                        >
                            {t('submission.withdraw')}
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
