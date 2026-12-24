import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Check,
    Download,
    ExternalLink,
    Pencil,
} from 'lucide-react';
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { CField, describedBy, PdfPicker } from '@/components/conference/form';
import { pageLimitText } from '@/components/conference/paper-form';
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
import type {
    AuthorPaper,
    AuthorReview,
    CopyrightStatus,
    Criterion,
    PaperRevision,
} from '@/types/submissions';

type Permissions = Record<
    'edit' | 'withdraw' | 'revise' | 'uploadFinal' | 'uploadCopyright',
    boolean
>;

type Copyright = {
    status: CopyrightStatus | null;
    note: string | null;
    url: string | null;
    publisher: string | null;
    formUrl: string | null;
    ieee: { action: string; fields: Record<string, string> } | null;
};

type PageLimits = { min: number | null; max: number | null };

/** Registered -> In review -> Decision, as the author sees it. */
function Progress({ paper }: { paper: AuthorPaper }) {
    const t = useT();
    const reached =
        paper.status === 'submitted'
            ? 0
            : paper.status === 'under_review' ||
                paper.status === 'revision_requested'
              ? 1
              : 2;
    const steps: MessageKey[] = [
        'submission.stepRegistered',
        paper.status === 'revision_requested'
            ? 'status.revision_requested'
            : 'submission.stepReview',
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
                        className="grid content-start gap-2"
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

function Panel({
    id,
    title,
    children,
}: {
    id: string;
    title: string;
    children: ReactNode;
}) {
    return (
        <section
            aria-labelledby={id}
            className="grid gap-4 rounded-xl border border-c-line bg-c-surface p-5"
        >
            <h2 id={id} className="font-display text-xl font-bold">
                {title}
            </h2>
            {children}
        </section>
    );
}

/** One PDF field, with the size and page limits as its hint. */
function PdfField({
    id,
    label,
    hideLabel = false,
    file,
    onChange,
    error,
    maxFileKb,
    pageLimits,
}: {
    id: string;
    label: string;
    hideLabel?: boolean;
    file: File | null;
    onChange: (file: File | null) => void;
    error?: string;
    maxFileKb: number;
    pageLimits?: PageLimits;
}) {
    const t = useT();
    const pages = pageLimits && pageLimitText(pageLimits, t);

    return (
        <CField
            id={id}
            label={label}
            className={hideLabel ? '[&>label:first-child]:sr-only' : undefined}
            hint={
                t('submit.fileHint', { size: Math.round(maxFileKb / 1024) }) +
                (pages ? ` ${pages}.` : '')
            }
            error={error}
        >
            <PdfPicker
                id={id}
                file={file}
                onChange={onChange}
                chooseLabel={t('submit.fileChoose')}
                changeLabel={t('submit.fileChange')}
                invalid={Boolean(error)}
                describedById={error ? `${id}-error` : `${id}-hint`}
            />
        </CField>
    );
}

function ReviseForm({
    paper,
    maxFileKb,
    pageLimits,
}: {
    paper: AuthorPaper;
    maxFileKb: number;
    pageLimits: PageLimits;
}) {
    const conference = useConference();
    const t = useT();
    const form = useForm<{ paper: File | null; response: string }>({
        paper: null,
        response: '',
    });

    return (
        <form
            noValidate
            className="grid gap-5"
            onSubmit={(event) => {
                event.preventDefault();
                form.post(
                    `${conference.path}/submissions/${paper.id}/revision`,
                    { forceFormData: true, preserveScroll: true },
                );
            }}
        >
            <PdfField
                id="revised-paper"
                label={t('submission.revisedPaper')}
                file={form.data.paper}
                onChange={(file) => form.setData('paper', file)}
                error={form.errors.paper}
                maxFileKb={maxFileKb}
                pageLimits={pageLimits}
            />
            <CField
                id="response"
                label={t('submission.response')}
                hint={t('submission.responseHint')}
                error={form.errors.response}
            >
                <textarea
                    id="response"
                    rows={8}
                    className="c-input"
                    value={form.data.response}
                    onChange={(event) =>
                        form.setData('response', event.target.value)
                    }
                    {...describedBy('response', form.errors.response, true)}
                />
            </CField>
            <button
                type="submit"
                className="c-button c-focus w-full sm:w-fit"
                disabled={!form.data.paper || form.processing}
            >
                {t('submission.reviseSend')}
            </button>
        </form>
    );
}

function FinalVersion({
    paper,
    deadline,
    canUpload,
    maxFileKb,
    pageLimits,
}: {
    paper: AuthorPaper;
    deadline: string;
    canUpload: boolean;
    maxFileKb: number;
    pageLimits: PageLimits;
}) {
    const conference = useConference();
    const t = useT();
    const form = useForm<{ paper: File | null }>({ paper: null });
    const date = formatDay(deadline, conference.locale);

    return (
        <Panel id="final-title" title={t('submission.final')}>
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
                canUpload && (
                    <p className="text-c-muted">
                        {t('submission.finalIntro', { date })}
                    </p>
                )
            )}
            {canUpload ? (
                <form
                    noValidate
                    className="grid gap-4"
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
                    <PdfField
                        id="final-paper"
                        label={t('submission.final')}
                        hideLabel
                        file={form.data.paper}
                        onChange={(file) => form.setData('paper', file)}
                        error={form.errors.paper}
                        maxFileKb={maxFileKb}
                        pageLimits={pageLimits}
                    />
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
            ) : (
                <p className="text-c-muted">
                    {t('submission.finalClosed', { date })}
                </p>
            )}
        </Panel>
    );
}

function CopyrightForm({
    paper,
    copyright,
    canUpload,
    maxFileKb,
}: {
    paper: AuthorPaper;
    copyright: Copyright;
    canUpload: boolean;
    maxFileKb: number;
}) {
    const conference = useConference();
    const t = useT();
    const form = useForm<{ form: File | null }>({ form: null });

    return (
        <Panel
            id="copyright-title"
            title={
                copyright.publisher
                    ? `${t('copyright.title')} (${copyright.publisher})`
                    : t('copyright.title')
            }
        >
            {copyright.status === null && (
                <p className="text-c-muted">{t('copyright.intro')}</p>
            )}
            {copyright.status === 'pending' && <p>{t('copyright.pending')}</p>}
            {copyright.status === 'approved' && (
                <p className="flex items-center gap-2 font-medium">
                    <Check
                        className="size-5 text-c-accent-text"
                        aria-hidden="true"
                    />
                    {t('copyright.approved')}
                </p>
            )}
            {copyright.status === 'returned' && (
                <div className="rounded-lg border border-c-danger/40 p-4">
                    <p className="font-medium text-c-danger">
                        {t('copyright.returned')}
                    </p>
                    <p className="mt-1 whitespace-pre-line">{copyright.note}</p>
                </div>
            )}

            {copyright.url && (
                <a
                    href={copyright.url}
                    className="c-link c-focus w-fit rounded-sm"
                >
                    {t('copyright.see')}
                </a>
            )}

            {canUpload && (
                <>
                    {copyright.ieee ? (
                        <form
                            method="post"
                            action={copyright.ieee.action}
                            target="_blank"
                            className="grid gap-2"
                        >
                            {Object.entries(copyright.ieee.fields).map(
                                ([name, value]) => (
                                    <input
                                        key={name}
                                        type="hidden"
                                        name={name}
                                        value={value}
                                    />
                                ),
                            )}
                            <button
                                type="submit"
                                className="c-button-quiet c-focus w-fit"
                            >
                                <ExternalLink
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                {t('copyright.ieee')}
                            </button>
                            <p className="text-sm text-c-muted">
                                {t('copyright.ieeeHint')}
                            </p>
                        </form>
                    ) : (
                        copyright.formUrl && (
                            <a
                                href={copyright.formUrl}
                                className="c-button-quiet c-focus w-fit"
                            >
                                <Download
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                {t('copyright.blank')}
                            </a>
                        )
                    )}
                    <form
                        noValidate
                        className="grid gap-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.post(
                                `${conference.path}/submissions/${paper.id}/copyright`,
                                {
                                    forceFormData: true,
                                    preserveScroll: true,
                                    onSuccess: () => form.reset(),
                                },
                            );
                        }}
                    >
                        <PdfField
                            id="copyright-form"
                            label={t('copyright.title')}
                            hideLabel
                            file={form.data.form}
                            onChange={(file) => form.setData('form', file)}
                            error={form.errors.form}
                            maxFileKb={maxFileKb}
                        />
                        <button
                            type="submit"
                            className="c-button c-focus w-full sm:w-fit"
                            disabled={!form.data.form || form.processing}
                        >
                            {t('copyright.send')}
                        </button>
                    </form>
                </>
            )}
        </Panel>
    );
}

function Reviews({ reviews }: { reviews: AuthorReview[] }) {
    const t = useT();
    const rounds = [...new Set(reviews.map((review) => review.round))].sort(
        (a, b) => b - a,
    );

    return rounds.map((round) => (
        <div key={round} className="grid gap-4">
            {(rounds.length > 1 || round > 1) && (
                <h3 className="font-semibold text-c-muted">
                    {t('submission.round', { n: round })}
                </h3>
            )}
            {reviews
                .filter((review) => review.round === round)
                .map((review) => (
                    <article
                        key={review.label}
                        className="rounded-xl border border-c-line bg-c-surface p-5"
                    >
                        <h4 className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                            {t('submission.review', { n: review.label })}
                            {review.score !== null && (
                                <span className="rounded-full bg-c-paper px-3 py-1 text-sm font-medium">
                                    {t('submission.score', { n: review.score })}
                                </span>
                            )}
                        </h4>
                        {review.criteria && (
                            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                                {Object.entries(review.criteria).map(
                                    ([criterion, score]) => (
                                        <div
                                            key={criterion}
                                            className="flex gap-1.5"
                                        >
                                            <dt className="text-c-muted">
                                                {t(
                                                    `criterion.${criterion as Criterion}`,
                                                )}
                                            </dt>
                                            <dd className="font-medium">
                                                {score}/5
                                            </dd>
                                        </div>
                                    ),
                                )}
                            </dl>
                        )}
                        <p className="mt-3 whitespace-pre-line">
                            {review.comments}
                        </p>
                    </article>
                ))}
        </div>
    ));
}

function PastRevision({ revision }: { revision: PaperRevision }) {
    const conference = useConference();
    const t = useT();

    return (
        <li className="grid gap-2 rounded-xl border border-c-line bg-c-surface p-5">
            <p className="font-semibold">
                {t(
                    revision.kind === 'minor'
                        ? 'submission.revisionMinor'
                        : 'submission.revisionMajor',
                )}
            </p>
            {revision.submittedAt && (
                <p className="text-sm text-c-muted">
                    {t('submission.revisionSent', {
                        date: formatDay(
                            revision.submittedAt.slice(0, 10),
                            conference.locale,
                        ),
                    })}
                </p>
            )}
            {revision.response && (
                <p className="whitespace-pre-line">{revision.response}</p>
            )}
            {revision.previousUrl && (
                <a
                    href={revision.previousUrl}
                    className="c-link c-focus w-fit rounded-sm text-sm"
                >
                    {t('submission.previousVersion')}
                </a>
            )}
        </li>
    );
}

export default function Submission({
    submission: paper,
    keyDates,
    can,
    copyright,
    maxFileKb,
    pageLimits,
}: {
    submission: AuthorPaper;
    keyDates: KeyDate[];
    can: Permissions;
    copyright: Copyright | null;
    maxFileKb: number;
    pageLimits: PageLimits;
}) {
    const conference = useConference();
    const t = useT();
    const [confirming, setConfirming] = useState(false);
    const base = `${conference.path}/submissions/${paper.id}`;
    const day = (date: string) => formatDay(date, conference.locale);
    const dateOf = (key: KeyDate['key']) =>
        keyDates.find((date) => date.key === key)?.date ?? conference.startsOn;

    const openRevision =
        paper.status === 'revision_requested'
            ? paper.revisions.find((revision) => !revision.submittedAt)
            : undefined;
    const pastRevisions = paper.revisions.filter(
        (revision) => revision.submittedAt,
    );
    const decided = paper.status === 'accepted' || paper.status === 'rejected';

    const note: Record<AuthorPaper['status'], string> = {
        submitted: t('submission.waiting'),
        under_review: t('submission.inReview', {
            date: day(dateOf('notification')),
        }),
        revision_requested: openRevision
            ? t(
                  openRevision.late
                      ? 'submission.revisionLate'
                      : 'submission.revisionNote',
                  { date: day(openRevision.dueOn) },
              )
            : '',
        accepted: t('submission.acceptedNote'),
        rejected: t('submission.rejectedNote'),
        withdrawn: t('submission.withdrawnNote'),
    };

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

                {paper.status === 'submitted' && !paper.paperUrl ? (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-c-mark bg-c-surface p-4">
                        <p className="flex items-start gap-3 text-lg">
                            <AlertTriangle
                                className="mt-1 size-5 shrink-0 text-c-mark-text"
                                aria-hidden="true"
                            />
                            {t('submission.missingPaper', {
                                date: day(dateOf('submission')),
                            })}
                        </p>
                        {can.edit && (
                            <Link
                                href={`${base}/edit`}
                                className="c-button c-focus"
                            >
                                {t('submission.addPaper')}
                            </Link>
                        )}
                    </div>
                ) : (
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
                )}

                {openRevision && (
                    <Panel
                        id="revision-title"
                        title={t(
                            openRevision.kind === 'minor'
                                ? 'submission.revisionMinor'
                                : 'submission.revisionMajor',
                        )}
                    >
                        {openRevision.message && (
                            <div className="border-s-4 border-c-accent ps-4">
                                <h3 className="font-semibold">
                                    {t('submission.decisionMessage')}
                                </h3>
                                <p className="mt-1 whitespace-pre-line">
                                    {openRevision.message}
                                </p>
                            </div>
                        )}
                        {can.revise && (
                            <ReviseForm
                                paper={paper}
                                maxFileKb={maxFileKb}
                                pageLimits={pageLimits}
                            />
                        )}
                    </Panel>
                )}

                {paper.status === 'accepted' && (
                    <>
                        <FinalVersion
                            paper={paper}
                            deadline={dateOf('finalVersion')}
                            canUpload={can.uploadFinal}
                            maxFileKb={maxFileKb}
                            pageLimits={pageLimits}
                        />
                        {copyright && (
                            <CopyrightForm
                                paper={paper}
                                copyright={copyright}
                                canUpload={can.uploadCopyright}
                                maxFileKb={maxFileKb}
                            />
                        )}
                        {conference.registrationOpen ? (
                            <Link
                                href={`${conference.path}/register?paper=${paper.id}`}
                                className="c-button c-focus w-fit"
                            >
                                {t('submission.registerLink')}
                            </Link>
                        ) : (
                            <Link
                                href={`${conference.path}/fees`}
                                className="c-link c-focus -mt-4 w-fit rounded-sm"
                            >
                                {t('submission.feesLink')}
                            </Link>
                        )}
                    </>
                )}

                {(decided || paper.reviews.length > 0) && (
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
                            <Reviews reviews={paper.reviews} />
                        )}
                    </section>
                )}

                {pastRevisions.length > 0 && (
                    <section
                        aria-labelledby="revisions-title"
                        className="grid gap-4"
                    >
                        <h2
                            id="revisions-title"
                            className="font-display text-2xl font-bold"
                        >
                            {t('submission.revisions')}
                        </h2>
                        <ul className="grid gap-4">
                            {pastRevisions.map((revision) => (
                                <PastRevision
                                    key={revision.round}
                                    revision={revision}
                                />
                            ))}
                        </ul>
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
                        {paper.specialSession && (
                            <>
                                <dt className="text-c-muted">
                                    {t('submit.specialSession')}
                                </dt>
                                <dd>{paper.specialSession}</dd>
                            </>
                        )}
                        {paper.presentation && (
                            <>
                                <dt className="text-c-muted">
                                    {t('submit.presentation')}
                                </dt>
                                <dd>
                                    {t(`presentation.${paper.presentation}`)}
                                </dd>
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
                                        {author.corresponding &&
                                            paper.authors.length > 1 && (
                                                <span className="text-sm text-c-muted">
                                                    {' '}
                                                    ({t('submit.corresponding')}
                                                    )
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
                        {paper.annexes.length > 0 && (
                            <>
                                <dt className="text-c-muted">
                                    {t('submit.annexes')}
                                </dt>
                                <dd>
                                    <ul className="grid gap-1">
                                        {paper.annexes.map((annex) => (
                                            <li key={annex.id}>
                                                <a
                                                    href={annex.url}
                                                    className="c-link c-focus rounded-sm"
                                                >
                                                    {annex.name}
                                                </a>
                                            </li>
                                        ))}
                                    </ul>
                                </dd>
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
                    <div className="flex flex-wrap items-center gap-3">
                        {can.edit && (
                            <Link
                                href={`${base}/edit`}
                                className="c-button-quiet c-focus"
                            >
                                <Pencil className="size-4" aria-hidden="true" />
                                {t('submission.edit')}
                            </Link>
                        )}
                        {paper.paperUrl && (
                            <a
                                href={paper.paperUrl}
                                className="c-button-quiet c-focus"
                            >
                                <Download
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                {t('submission.download')}
                                {paper.pages !== null && (
                                    <span className="font-normal text-c-muted">
                                        (
                                        {t(
                                            paper.pages === 1
                                                ? 'submission.onePage'
                                                : 'submission.pages',
                                            {
                                                n: paper.pages,
                                            },
                                        )}
                                        )
                                    </span>
                                )}
                            </a>
                        )}
                        {can.withdraw && (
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
                                    `${base}/withdraw`,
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
