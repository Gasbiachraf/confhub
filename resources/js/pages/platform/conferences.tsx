import { Head, Link } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import ConferenceCard from '@/components/platform/conference-card';
import { photos } from '@/components/platform/photos';
import PlatformLayout from '@/layouts/platform-layout';
import { formatDayRange } from '@/lib/conference';
import { register } from '@/routes';
import type { ConferenceSummary } from '@/types/conference';

/** Lower-cases and strips accents, so "fes" finds "Fès". */
const fold = (text: string) =>
    text
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();

const matches = (conference: ConferenceSummary, query: string) =>
    fold(
        [
            conference.acronym,
            conference.name,
            conference.city ?? '',
            conference.establishment.name,
        ].join(' '),
    ).includes(query);

/**
 * Directory of published conferences: upcoming ones as cards, searchable,
 * with a filter for calls that still accept papers; past ones as a list.
 */
export default function Conferences({
    upcoming,
    past,
}: {
    upcoming: ConferenceSummary[];
    past: ConferenceSummary[];
}) {
    const searchId = useId();
    const [query, setQuery] = useState('');
    const [openOnly, setOpenOnly] = useState(false);

    const folded = fold(query.trim());
    const shown = useMemo(
        () =>
            upcoming.filter(
                (conference) =>
                    (!openOnly || conference.submissionsOpen) &&
                    matches(conference, folded),
            ),
        [upcoming, openOnly, folded],
    );
    const shownPast = past.filter((conference) => matches(conference, folded));
    const openCount = upcoming.filter((c) => c.submissionsOpen).length;
    const filtering = folded !== '' || openOnly;

    return (
        <PlatformLayout>
            <Head title="Conférences">
                <meta
                    name="description"
                    content="Les conférences scientifiques publiées : appels à communications ouverts, dates, villes et programmes."
                />
            </Head>

            <section className="relative isolate overflow-hidden bg-[#0B2530] text-white">
                <img
                    src={photos.participants.src}
                    width={photos.participants.width}
                    height={photos.participants.height}
                    alt=""
                    className="absolute inset-0 -z-10 size-full object-cover object-[50%_35%]"
                />
                <div
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0B2530] via-[#0B2530]/90 to-[#0B2530]/50 rtl:bg-gradient-to-l"
                />
                <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
                    <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
                        Conférences
                    </h1>
                    <p className="mt-4 max-w-[55ch] text-lg text-white/85">
                        Trouvez un appel à communications ouvert pour soumettre
                        votre article, ou préparez votre venue : programme,
                        frais et ville d'accueil.
                    </p>
                    <p className="mt-6 text-sm text-white/75">
                        {upcoming.length} à venir · {openCount}{' '}
                        {openCount > 1 ? 'appels ouverts' : 'appel ouvert'}
                    </p>
                </div>
            </section>

            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                <div
                    role="search"
                    className="flex flex-col gap-4 rounded-2xl border border-c-line bg-c-surface p-4 sm:flex-row sm:items-center"
                >
                    <label htmlFor={searchId} className="sr-only">
                        Rechercher une conférence
                    </label>
                    <div className="relative flex-1">
                        <Search
                            className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-c-muted"
                            aria-hidden="true"
                        />
                        <input
                            id={searchId}
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Sigle, nom, ville ou établissement"
                            className="c-input ps-10"
                        />
                    </div>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
                        <input
                            type="checkbox"
                            checked={openOnly}
                            onChange={(event) =>
                                setOpenOnly(event.target.checked)
                            }
                            className="size-5 accent-[#0F5B6E]"
                        />
                        Appel à communications ouvert
                    </label>
                </div>

                <section aria-labelledby="upcoming-title" className="mt-12">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2
                            id="upcoming-title"
                            className="font-display text-2xl font-bold"
                        >
                            À venir
                        </h2>
                        <p className="text-sm text-c-muted" aria-live="polite">
                            {filtering &&
                                `${shown.length} résultat${shown.length > 1 ? 's' : ''}`}
                        </p>
                    </div>

                    {shown.length === 0 ? (
                        <div className="mt-6 rounded-2xl border border-dashed border-c-line p-10 text-center">
                            <p className="font-medium">
                                {filtering
                                    ? 'Aucune conférence ne correspond à votre recherche.'
                                    : "Aucune conférence à venir n'est publiée pour le moment."}
                            </p>
                            {filtering ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setQuery('');
                                        setOpenOnly(false);
                                    }}
                                    className="c-button-quiet c-focus mt-4"
                                >
                                    Effacer les filtres
                                </button>
                            ) : (
                                <Link
                                    href={register()}
                                    className="c-button c-focus mt-4"
                                >
                                    Publier la vôtre
                                </Link>
                            )}
                        </div>
                    ) : (
                        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {shown.map((conference) => (
                                <li key={conference.path}>
                                    <ConferenceCard conference={conference} />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {shownPast.length > 0 && !openOnly && (
                    <section aria-labelledby="past-title" className="mt-16">
                        <h2
                            id="past-title"
                            className="font-display text-2xl font-bold"
                        >
                            Passées
                        </h2>
                        <ul className="mt-6 border-t border-c-line">
                            {shownPast.map((conference) => (
                                <li
                                    key={conference.path}
                                    className="border-b border-c-line"
                                >
                                    <Link
                                        href={conference.path}
                                        className="c-focus group grid gap-1 rounded-sm py-4 sm:grid-cols-[10rem_1fr_auto] sm:items-baseline sm:gap-6"
                                    >
                                        <span className="font-display text-lg font-bold group-hover:text-c-accent-text">
                                            {conference.acronym}
                                        </span>
                                        <span className="text-c-muted">
                                            {conference.name}
                                        </span>
                                        <span className="text-sm text-c-muted">
                                            {formatDayRange(
                                                conference.startsOn,
                                                conference.endsOn,
                                                'fr',
                                            )}
                                            {conference.city &&
                                                `, ${conference.city}`}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </PlatformLayout>
    );
}
