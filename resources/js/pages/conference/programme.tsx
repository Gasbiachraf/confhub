import { Head } from '@inertiajs/react';
import { MapPin, UserRound } from 'lucide-react';
import PageHeading from '@/components/conference/page-heading';
import SpecialProgramme from '@/components/conference/special-programme';
import { formatDay, useConference, useT } from '@/lib/conference';
import { cn } from '@/lib/utils';
import type { ProgrammeDay, SpecialSession } from '@/types/conference';

export default function Programme({
    days,
    specialSessions,
}: {
    days: ProgrammeDay[];
    specialSessions: SpecialSession[];
}) {
    const conference = useConference();
    const t = useT();
    const hasSpecial =
        specialSessions.length > 0 ||
        days.some((day) =>
            day.sessions.some((session) => session.type === 'workshop'),
        );

    return (
        <>
            <Head title={`${t('programme.title')} - ${conference.acronym}`} />
            <PageHeading title={t('programme.title')} />

            {days.length === 0 ? (
                <p className="mx-auto max-w-6xl px-4 py-12 text-lg text-c-muted sm:px-6">
                    {t('programme.empty')}
                </p>
            ) : (
                <>
                    <nav
                        aria-label={t('programme.days')}
                        className="sticky top-14 z-30 border-b border-c-line bg-c-paper/95 backdrop-blur"
                    >
                        <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-2 sm:px-6">
                            {days.map((day) => (
                                <li key={day.date} className="shrink-0">
                                    <a
                                        href={`#day-${day.date}`}
                                        className="c-focus flex h-11 items-center rounded-full border border-c-line bg-c-surface px-4 text-sm font-medium capitalize hover:border-c-accent-text"
                                    >
                                        {formatDay(
                                            day.date,
                                            conference.locale,
                                            {
                                                weekday: 'short',
                                                day: 'numeric',
                                                month: 'short',
                                            },
                                        )}
                                    </a>
                                </li>
                            ))}
                            {hasSpecial && (
                                <li className="shrink-0">
                                    <a
                                        href="#special-sessions"
                                        className="c-focus flex h-11 items-center rounded-full border border-c-line bg-c-surface px-4 text-sm font-medium hover:border-c-accent-text"
                                    >
                                        {t('programme.special')}
                                    </a>
                                </li>
                            )}
                        </ul>
                    </nav>

                    <div className="mx-auto max-w-6xl px-4 sm:px-6">
                        {days.map((day) => (
                            <section
                                key={day.date}
                                id={`day-${day.date}`}
                                aria-labelledby={`heading-${day.date}`}
                                className="grid scroll-mt-32 gap-6 border-b border-c-line py-10 last:border-0 lg:grid-cols-[1fr_3fr]"
                            >
                                <h2
                                    id={`heading-${day.date}`}
                                    className="font-display text-2xl font-bold capitalize lg:sticky lg:top-36 lg:self-start"
                                >
                                    {formatDay(day.date, conference.locale, {
                                        weekday: 'long',
                                        day: 'numeric',
                                        month: 'long',
                                    })}
                                </h2>

                                <ol>
                                    {day.sessions.map((session) => {
                                        const quiet = session.type === 'break';

                                        return (
                                            <li
                                                key={session.id}
                                                className="grid grid-cols-[4.5rem_1fr] gap-x-4 border-t border-c-line py-4 first:border-0 first:pt-0 sm:grid-cols-[7rem_1fr]"
                                            >
                                                <p
                                                    className="pt-0.5 text-sm text-c-muted tabular-nums"
                                                    dir="ltr"
                                                >
                                                    <time>
                                                        {session.startsAt}
                                                    </time>
                                                    <span className="max-sm:block">
                                                        <span className="max-sm:hidden">
                                                            {' '}
                                                            –{' '}
                                                        </span>
                                                        <time>
                                                            {session.endsAt}
                                                        </time>
                                                    </span>
                                                </p>
                                                <div>
                                                    {!quiet && (
                                                        <p
                                                            className={cn(
                                                                'mb-1 text-sm font-semibold',
                                                                session.type ===
                                                                    'keynote'
                                                                    ? 'text-c-mark-text'
                                                                    : 'text-c-accent-text',
                                                            )}
                                                        >
                                                            {t(
                                                                session.specialSessionId
                                                                    ? 'session.special'
                                                                    : `session.${session.type}`,
                                                            )}
                                                        </p>
                                                    )}
                                                    <h3
                                                        className={cn(
                                                            'text-lg',
                                                            quiet
                                                                ? 'text-c-muted'
                                                                : 'font-semibold',
                                                        )}
                                                    >
                                                        {session.title}
                                                    </h3>
                                                    {(session.speaker ||
                                                        (session.location &&
                                                            !quiet)) && (
                                                        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-c-muted">
                                                            {session.speaker && (
                                                                <li className="flex items-center gap-1.5 text-c-ink">
                                                                    <UserRound
                                                                        className="size-4"
                                                                        aria-hidden="true"
                                                                    />
                                                                    {
                                                                        session.speaker
                                                                    }
                                                                </li>
                                                            )}
                                                            {session.location &&
                                                                !quiet && (
                                                                    <li className="flex items-center gap-1.5">
                                                                        <MapPin
                                                                            className="size-4"
                                                                            aria-hidden="true"
                                                                        />
                                                                        {
                                                                            session.location
                                                                        }
                                                                    </li>
                                                                )}
                                                        </ul>
                                                    )}
                                                    {session.specialSessionId && (
                                                        <a
                                                            href={`#special-${session.specialSessionId}`}
                                                            aria-label={`${t('programme.about')}: ${session.title}`}
                                                            className="c-focus c-link mt-2 inline-block rounded-sm text-sm font-medium"
                                                        >
                                                            {t(
                                                                'programme.about',
                                                            )}
                                                        </a>
                                                    )}
                                                    {session.papers.length >
                                                        0 && (
                                                        <ol className="mt-3 max-w-[65ch] list-decimal space-y-2 ps-5 marker:text-c-muted">
                                                            {session.papers.map(
                                                                (paper) => (
                                                                    <li
                                                                        key={
                                                                            paper.id
                                                                        }
                                                                    >
                                                                        <span className="font-medium">
                                                                            {
                                                                                paper.title
                                                                            }
                                                                        </span>
                                                                        <span className="block text-sm text-c-muted">
                                                                            {
                                                                                paper.authors
                                                                            }
                                                                        </span>
                                                                    </li>
                                                                ),
                                                            )}
                                                        </ol>
                                                    )}
                                                    {session.description && (
                                                        <p className="mt-2 max-w-[65ch] text-c-muted">
                                                            {
                                                                session.description
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ol>
                            </section>
                        ))}
                    </div>
                </>
            )}

            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <SpecialProgramme
                    specialSessions={specialSessions}
                    days={days}
                />
            </div>
        </>
    );
}
