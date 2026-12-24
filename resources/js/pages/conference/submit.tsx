import { Head, Link, useForm } from '@inertiajs/react';
import { AlertCircle } from 'lucide-react';
import PageHeading from '@/components/conference/page-heading';
import PaperFields, { initialPaper } from '@/components/conference/paper-form';
import type {
    EditablePaper,
    PaperData,
    PaperFormOptions,
} from '@/components/conference/paper-form';
import { formatDay, useConference, useT } from '@/lib/conference';

/** Submits a new paper, or corrects one that was sent before the deadline. */
export default function Submit({
    open,
    author,
    paper,
    ...options
}: PaperFormOptions & {
    open: boolean;
    author: { name: string; email: string; affiliation: string | null } | null;
    paper: EditablePaper | null;
}) {
    const conference = useConference();
    const t = useT();
    const form = useForm<PaperData>(initialPaper(options, paper, author));
    const errors = form.errors as Record<string, string | undefined>;
    const hasErrors = Object.values(errors).some(Boolean);
    const date = formatDay(options.deadline, conference.locale);
    const paperDate =
        options.paperDeadline &&
        formatDay(options.paperDeadline, conference.locale);
    const title = paper
        ? t('submit.editTitle', { n: paper.number })
        : t('submit.title');

    if (!open) {
        return (
            <>
                <Head title={`${title} - ${conference.acronym}`} />
                <PageHeading title={t('submit.closedTitle')}>
                    {t('submit.closed', { date })}
                </PageHeading>
                <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
                    <Link
                        href={`${conference.path}/submissions`}
                        className="c-button"
                    >
                        {t('nav.mySubmissions')}
                    </Link>
                </div>
            </>
        );
    }

    const back = `${conference.path}/submissions${paper ? `/${paper.id}` : ''}`;

    return (
        <>
            <Head title={`${title} - ${conference.acronym}`} />
            <PageHeading title={title}>
                {paper
                    ? t('submit.editIntro', { date: paperDate ?? date })
                    : paperDate
                      ? t('submit.introAbstract', { date, paper: paperDate })
                      : t('submit.intro', { date })}
            </PageHeading>

            <form
                noValidate
                className="mx-auto grid max-w-3xl gap-10 px-4 py-10 sm:px-6"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post(paper ? back : `${conference.path}/submissions`, {
                        forceFormData: true,
                        preserveScroll: true,
                    });
                }}
            >
                {conference.hasGuidelines && (
                    <Link
                        href={`${conference.path}/guidelines`}
                        className="c-link c-focus -mb-4 w-fit rounded-sm"
                    >
                        {t('guidelines.read')}
                    </Link>
                )}

                {hasErrors && (
                    <div
                        role="alert"
                        className="flex items-start gap-3 rounded-xl border border-c-danger/40 bg-c-surface p-4 text-c-danger"
                    >
                        <AlertCircle
                            className="mt-0.5 size-5 shrink-0"
                            aria-hidden="true"
                        />
                        <p className="font-medium">{t('submit.errors')}</p>
                    </div>
                )}

                <PaperFields
                    data={form.data}
                    set={(patch) => form.setData({ ...form.data, ...patch })}
                    errors={errors}
                    options={options}
                    paper={paper}
                    askOriginality={paper === null}
                    locale={conference.locale}
                    t={t}
                />

                <div className="flex flex-col gap-4 border-t border-c-line pt-8 sm:flex-row sm:items-center">
                    <button
                        type="submit"
                        className="c-button c-focus w-full sm:w-fit"
                        disabled={form.processing}
                    >
                        {paper ? t('submit.save') : t('submit.send')}
                    </button>
                    {paper && (
                        <Link href={back} className="c-button-quiet c-focus">
                            {t('submission.cancel')}
                        </Link>
                    )}
                    {form.progress && (
                        <progress
                            className="h-2 w-full max-w-48 accent-c-accent"
                            value={form.progress.percentage}
                            max={100}
                        />
                    )}
                </div>
            </form>
        </>
    );
}
