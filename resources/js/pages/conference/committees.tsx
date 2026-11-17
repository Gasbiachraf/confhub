import { Head } from '@inertiajs/react';
import PageHeading from '@/components/conference/page-heading';
import { useConference, useT } from '@/lib/conference';
import type { Committee } from '@/types/conference';

export default function Committees({
    committees,
}: {
    committees: Committee[];
}) {
    const conference = useConference();
    const t = useT();

    return (
        <>
            <Head title={`${t('committees.title')} - ${conference.acronym}`} />
            <PageHeading title={t('committees.title')} />

            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                {committees.length === 0 && (
                    <p className="py-12 text-lg text-c-muted">
                        {t('committees.empty')}
                    </p>
                )}

                {committees.map((committee) => (
                    <section
                        key={committee.id}
                        aria-labelledby={`committee-${committee.id}`}
                        className="grid gap-6 border-b border-c-line py-10 last:border-0 lg:grid-cols-[1fr_3fr]"
                    >
                        <h2
                            id={`committee-${committee.id}`}
                            className="font-display text-2xl font-bold"
                        >
                            {t(`committee.${committee.type}`)}
                        </h2>

                        <ul className="grid gap-x-10 sm:grid-cols-2">
                            {committee.members.map((member) => (
                                <li
                                    key={member.id}
                                    className="border-t border-c-line py-3.5"
                                >
                                    <p className="flex flex-wrap items-baseline gap-x-2">
                                        <span className="text-lg font-semibold">
                                            {member.name}
                                        </span>
                                        {member.role && (
                                            <span className="rounded-full bg-c-accent px-2.5 py-0.5 text-xs font-semibold text-c-on-accent">
                                                {member.role}
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-c-muted">
                                        {[member.affiliation, member.country]
                                            .filter(Boolean)
                                            .join(', ')}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </>
    );
}
