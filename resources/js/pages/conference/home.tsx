import { Head, Link } from '@inertiajs/react';
import { CalendarDays, MapPin } from 'lucide-react';
import SpeakerPhoto from '@/components/conference/speaker-photo';
import KeyDates, {
    dateLabels,
    nextMilestone,
    useRelativeDay,
} from '@/components/conference/key-dates';
import Zellige from '@/components/conference/zellige';
import {
    formatDay,
    formatDayRange,
    formatMoney,
    useConference,
    useT,
} from '@/lib/conference';
import type {
    Fee,
    KeyDate,
    Partner,
    Speaker,
    SpecialSession,
    Topic,
} from '@/types/conference';

const partnerKinds = ['organiser', 'technical', 'sponsor'] as const;

/** Logos sit on white: most are drawn for it, in dark mode too. */
function PartnerLogo({ partner }: { partner: Partner }) {
    const content = partner.image ? (
        <img
            src={partner.image}
            alt={partner.name}
            loading="lazy"
            className="max-h-14 max-w-36 object-contain"
        />
    ) : (
        <span className="font-semibold text-[#13222B]">{partner.name}</span>
    );
    const box =
        'flex h-20 min-w-36 items-center justify-center rounded-lg border border-c-line bg-white px-5';

    return partner.website ? (
        <a
            href={partner.website}
            target="_blank"
            rel="noreferrer"
            className={`c-focus ${box} hover:border-c-accent-text`}
        >
            {content}
        </a>
    ) : (
        <div className={box}>{content}</div>
    );
}

export default function Home({
    description,
    keyDates,
    topics,
    fees,
    late,
    speakers,
    specialSessions,
    partners,
}: {
    description: string | null;
    keyDates: KeyDate[];
    topics: Topic[];
    fees: Fee[];
    /** The early-bird price is over. */
    late: boolean;
    speakers: Speaker[];
    specialSessions: SpecialSession[];
    partners: Partner[];
}) {
    const conference = useConference();
    const t = useT();
    const relative = useRelativeDay();
    const next = keyDates[nextMilestone(keyDates)];

    return (
        <>
            <Head title={conference.acronym} />

            <section className="relative overflow-hidden bg-c-accent text-c-on-accent">
                {/* Tinted by the accent colour, so the text keeps its contrast. */}
                {conference.coverImage && (
                    <img
                        src={conference.coverImage}
                        alt=""
                        className="pointer-events-none absolute inset-0 size-full object-cover opacity-25 mix-blend-luminosity"
                    />
                )}
                <Zellige className="pointer-events-none absolute inset-y-0 end-0 h-full w-2/3 [mask-image:linear-gradient(to_left,black,transparent)] opacity-20 sm:w-1/2 rtl:[mask-image:linear-gradient(to_right,black,transparent)]" />

                <div className="relative mx-auto max-w-6xl px-4 pt-14 pb-10 sm:px-6 sm:pt-24 sm:pb-16">
                    <h1>
                        <span className="block font-display text-[clamp(3.25rem,13vw,8rem)] leading-[0.9] font-bold tracking-tight">
                            {conference.acronym}
                        </span>
                        <span className="mt-5 block max-w-[24ch] text-2xl leading-snug font-medium sm:text-3xl">
                            {conference.name}
                        </span>
                    </h1>

                    {conference.tagline && (
                        <p className="mt-5 max-w-[52ch] text-lg opacity-85">
                            {conference.tagline}
                        </p>
                    )}

                    <ul className="mt-8 flex flex-col gap-3 text-lg font-medium sm:flex-row sm:gap-8">
                        <li className="flex items-center gap-2.5">
                            <CalendarDays
                                className="size-5 shrink-0"
                                aria-hidden="true"
                            />
                            {formatDayRange(
                                conference.startsOn,
                                conference.endsOn,
                                conference.locale,
                            )}
                        </li>
                        {conference.venue && (
                            <li className="flex items-center gap-2.5">
                                <MapPin
                                    className="size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                {conference.venue}
                            </li>
                        )}
                    </ul>
                </div>

                <div className="relative border-t border-current/20">
                    <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        {next ? (
                            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                                <span className="rounded-full bg-c-mark px-3 py-1 text-sm font-semibold text-[#13222B]">
                                    {relative(next.date)}
                                </span>
                                <span>
                                    {t(dateLabels[next.key])},{' '}
                                    <time
                                        dateTime={next.date}
                                        className="font-semibold"
                                    >
                                        {formatDay(
                                            next.date,
                                            conference.locale,
                                        )}
                                    </time>
                                </span>
                            </p>
                        ) : (
                            <p>{t('home.allPassed')}</p>
                        )}
                        <div className="flex flex-col gap-3 sm:flex-row">
                            {conference.submissionsOpen && (
                                <Link
                                    href={`${conference.path}/submit`}
                                    className="c-focus-on-accent inline-flex h-11 items-center justify-center rounded-md bg-c-on-accent px-5 font-semibold text-c-accent"
                                >
                                    {t('nav.submit')}
                                </Link>
                            )}
                            <Link
                                href={`${conference.path}/programme`}
                                className={
                                    conference.submissionsOpen
                                        ? 'c-focus-on-accent inline-flex h-11 items-center justify-center rounded-md border border-current/40 px-5 font-semibold'
                                        : 'c-focus-on-accent inline-flex h-11 items-center justify-center rounded-md bg-c-on-accent px-5 font-semibold text-c-accent'
                                }
                            >
                                {t('home.programmeLink')}
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <section
                    aria-labelledby="dates"
                    className="border-b border-c-line py-12 sm:py-16"
                >
                    <h2
                        id="dates"
                        className="mb-8 font-display text-2xl font-bold sm:text-3xl"
                    >
                        {t('home.dates')}
                    </h2>
                    <KeyDates dates={keyDates} />
                </section>

                {description && (
                    <section
                        aria-labelledby="about"
                        className="grid gap-6 border-b border-c-line py-12 sm:py-16 lg:grid-cols-[1fr_2fr]"
                    >
                        <h2
                            id="about"
                            className="font-display text-2xl font-bold sm:text-3xl"
                        >
                            {t('home.about')}
                        </h2>
                        <div className="max-w-[65ch] space-y-4 text-lg leading-relaxed">
                            {description.split(/\n{2,}/).map((paragraph) => (
                                <p key={paragraph}>{paragraph}</p>
                            ))}
                        </div>
                    </section>
                )}

                {topics.length > 0 && (
                    <section
                        aria-labelledby="topics"
                        className="grid gap-6 border-b border-c-line py-12 sm:py-16 lg:grid-cols-[1fr_2fr]"
                    >
                        <div>
                            <h2
                                id="topics"
                                className="font-display text-2xl font-bold sm:text-3xl"
                            >
                                {t('home.topics')}
                            </h2>
                            <p className="mt-3 text-c-muted">
                                {t('home.topicsIntro')}
                            </p>
                        </div>
                        <ul className="grid gap-x-10 sm:grid-cols-2">
                            {topics.map((topic) => (
                                <li
                                    key={topic.id}
                                    className="border-t border-c-line py-4"
                                >
                                    <p className="text-lg font-semibold">
                                        {topic.name}
                                    </p>
                                    {topic.description && (
                                        <p className="mt-1 text-c-muted">
                                            {topic.description}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {speakers.length > 0 && (
                    <section
                        aria-labelledby="speakers"
                        className="grid gap-6 border-b border-c-line py-12 sm:py-16 lg:grid-cols-[1fr_2fr]"
                    >
                        <div>
                            <h2
                                id="speakers"
                                className="font-display text-2xl font-bold sm:text-3xl"
                            >
                                {t('home.speakers')}
                            </h2>
                            <Link
                                href={`${conference.path}/speakers`}
                                className="c-focus c-link mt-3 inline-block rounded-sm font-medium"
                            >
                                {t('home.speakersLink')}
                            </Link>
                        </div>
                        <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
                            {speakers.slice(0, 6).map((speaker) => (
                                <li
                                    key={speaker.id}
                                    className="flex items-center gap-4"
                                >
                                    <SpeakerPhoto
                                        speaker={speaker}
                                        className="size-16"
                                    />
                                    <div>
                                        <p className="text-lg font-semibold">
                                            {speaker.name}
                                        </p>
                                        <p className="text-c-muted">
                                            {[
                                                speaker.affiliation,
                                                speaker.country,
                                            ]
                                                .filter(Boolean)
                                                .join(', ')}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {specialSessions.length > 0 && (
                    <section
                        aria-labelledby="sessions"
                        className="grid gap-6 border-b border-c-line py-12 sm:py-16 lg:grid-cols-[1fr_2fr]"
                    >
                        <div>
                            <h2
                                id="sessions"
                                className="font-display text-2xl font-bold sm:text-3xl"
                            >
                                {t('home.sessions')}
                            </h2>
                            <p className="mt-3 text-c-muted">
                                {t('home.sessionsIntro')}
                            </p>
                        </div>
                        <ul>
                            {specialSessions.map((session) => (
                                <li
                                    key={session.id}
                                    className="border-t border-c-line py-4 first:border-0 first:pt-0"
                                >
                                    <p className="text-lg font-semibold">
                                        {session.title}
                                    </p>
                                    {session.description && (
                                        <p className="mt-1 max-w-[65ch] text-c-muted">
                                            {session.description}
                                        </p>
                                    )}
                                    {session.chair && (
                                        <p className="mt-2 text-sm">
                                            {t('session.chair', {
                                                name: [
                                                    session.chair,
                                                    session.chairAffiliation,
                                                ]
                                                    .filter(Boolean)
                                                    .join(', '),
                                            })}
                                            {session.contactEmail && (
                                                <>
                                                    {' · '}
                                                    <a
                                                        href={`mailto:${session.contactEmail}`}
                                                        className="c-link c-focus rounded-sm"
                                                        dir="ltr"
                                                    >
                                                        {session.contactEmail}
                                                    </a>
                                                </>
                                            )}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {fees.length > 0 && (
                    <section
                        aria-labelledby="fees"
                        className="grid gap-6 py-12 sm:py-16 lg:grid-cols-[1fr_2fr]"
                    >
                        <div>
                            <h2
                                id="fees"
                                className="font-display text-2xl font-bold sm:text-3xl"
                            >
                                {t('home.fees')}
                            </h2>
                            <Link
                                href={`${conference.path}/fees`}
                                className="c-focus c-link mt-3 inline-block rounded-sm font-medium"
                            >
                                {t('home.feesLink')}
                            </Link>
                        </div>
                        <dl className="grid gap-px overflow-hidden rounded-xl border border-c-line bg-c-line sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
                            {fees.map((fee) => (
                                <div
                                    key={fee.id}
                                    className="flex items-baseline justify-between gap-4 bg-c-surface p-5 sm:flex-col sm:justify-start sm:gap-2"
                                >
                                    <dt className="text-c-muted">
                                        {t(`fee.${fee.category}`)}
                                    </dt>
                                    <dd className="font-display text-2xl font-bold">
                                        {formatMoney(
                                            (late ? fee.lateAmount : null) ??
                                                fee.amount,
                                            conference.currency,
                                            conference.locale,
                                        )}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                )}

                {partners.length > 0 && (
                    <section
                        aria-labelledby="partners"
                        className="grid gap-8 border-t border-c-line py-12 sm:py-16"
                    >
                        <h2
                            id="partners"
                            className="font-display text-2xl font-bold sm:text-3xl"
                        >
                            {t('home.partners')}
                        </h2>
                        {partnerKinds
                            .map((kind) => ({
                                kind,
                                list: partners.filter(
                                    (partner) => partner.kind === kind,
                                ),
                            }))
                            .filter(({ list }) => list.length > 0)
                            .map(({ kind, list }) => (
                                <div key={kind} className="grid gap-3">
                                    <h3 className="text-c-muted">
                                        {t(`partner.${kind}`)}
                                    </h3>
                                    <ul className="flex flex-wrap gap-3">
                                        {list.map((partner) => (
                                            <li key={partner.id}>
                                                <PartnerLogo
                                                    partner={partner}
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                    </section>
                )}
            </div>
        </>
    );
}
