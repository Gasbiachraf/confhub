import { Head, Link } from '@inertiajs/react';
import { ChevronRight, Plus } from 'lucide-react';
import PageHeading from '@/components/conference/page-heading';
import { SubmissionStatusBadge } from '@/components/submission-status';
import { formatDay, useConference, useT } from '@/lib/conference';
import type { SubmissionStatus } from '@/types/submissions';

type Row = {
    id: number;
    number: number;
    title: string;
    topic: string | null;
    status: SubmissionStatus;
    submittedAt: string | null;
};

export default function Submissions({
    submissions,
    open,
}: {
    submissions: Row[];
    open: boolean;
}) {
    const conference = useConference();
    const t = useT();

    return (
        <>
            <Head title={`${t('submissions.title')} - ${conference.acronym}`} />
            <PageHeading title={t('submissions.title')} />

            <div className="mx-auto grid max-w-3xl gap-6 px-4 py-10 sm:px-6">
                {open && (
                    <Link
                        href={`${conference.path}/submit`}
                        className="c-button c-focus w-fit"
                    >
                        <Plus className="size-4" aria-hidden="true" />
                        {t('nav.submit')}
                    </Link>
                )}

                {submissions.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-c-line p-6 text-c-muted">
                        {t('submissions.empty')}
                    </p>
                ) : (
                    <ul className="divide-y divide-c-line overflow-hidden rounded-xl border border-c-line bg-c-surface">
                        {submissions.map((submission) => (
                            <li key={submission.id}>
                                <Link
                                    href={`${conference.path}/submissions/${submission.id}`}
                                    className="c-focus flex items-center gap-4 p-4 hover:bg-c-paper"
                                >
                                    <span className="min-w-0 flex-1">
                                        <span className="flex flex-wrap items-center gap-2 text-sm text-c-muted">
                                            {t('submissions.number', {
                                                n: submission.number,
                                            })}
                                            <SubmissionStatusBadge
                                                status={submission.status}
                                                label={t(
                                                    `status.${submission.status}`,
                                                )}
                                            />
                                        </span>
                                        <span className="mt-1 block font-semibold">
                                            {submission.title}
                                        </span>
                                        {submission.submittedAt && (
                                            <span className="mt-0.5 block text-sm text-c-muted">
                                                {t('submissions.submittedOn', {
                                                    date: formatDay(
                                                        submission.submittedAt.slice(
                                                            0,
                                                            10,
                                                        ),
                                                        conference.locale,
                                                    ),
                                                })}
                                            </span>
                                        )}
                                    </span>
                                    <ChevronRight
                                        className="size-5 shrink-0 text-c-muted rtl:rotate-180"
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
