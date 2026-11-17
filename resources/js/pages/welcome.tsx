import { Head, Link, usePage } from '@inertiajs/react';
import type { CSSProperties } from 'react';
import Zellige from '@/components/conference/zellige';
import { formatDayRange } from '@/lib/conference';
import { dashboard, login, register } from '@/routes';
import type { ConferenceSummary } from '@/types/conference';

const theme = {
    '--c-accent': '#0F5B6E',
    '--c-on-accent': '#FFFFFF',
} as CSSProperties;

export default function Welcome({
    conferences,
}: {
    conferences: ConferenceSummary[];
}) {
    const { auth, name } = usePage().props;

    return (
        <div
            className="conference-site flex min-h-screen flex-col bg-c-paper text-c-ink"
            style={theme}
        >
            <Head title="Sites de conférences" />

            <header className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
                <p className="font-display text-lg font-bold">{name}</p>
                <nav className="flex items-center gap-2 text-sm font-medium">
                    {auth.user ? (
                        <Link
                            href={dashboard()}
                            className="c-focus flex h-11 items-center rounded-md px-4"
                        >
                            Tableau de bord
                        </Link>
                    ) : (
                        <>
                            <Link
                                href={login()}
                                className="c-focus flex h-11 items-center rounded-md px-4"
                            >
                                Se connecter
                            </Link>
                            <Link
                                href={register()}
                                className="c-focus flex h-11 items-center rounded-md bg-c-accent px-4 text-c-on-accent"
                            >
                                Créer un compte
                            </Link>
                        </>
                    )}
                </nav>
            </header>

            <main className="flex-1">
                <section className="relative overflow-hidden border-y border-c-line bg-c-surface">
                    <Zellige className="pointer-events-none absolute inset-y-0 end-0 hidden h-full w-1/3 text-c-accent-text opacity-25 md:block" />
                    <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
                        <h1 className="max-w-[18ch] font-display text-4xl leading-tight font-bold tracking-tight sm:text-6xl">
                            Le site de votre conférence et la gestion des
                            articles, au même endroit.
                        </h1>
                        <p className="mt-6 max-w-[58ch] text-lg text-c-muted">
                            Chaque établissement crée le site de sa conférence
                            en quelques minutes : dates, frais, comités,
                            programme et ville d'accueil, lisibles sur mobile.
                        </p>
                    </div>
                </section>

                <section
                    aria-labelledby="conferences"
                    className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
                >
                    <h2
                        id="conferences"
                        className="font-display text-2xl font-bold"
                    >
                        Conférences publiées
                    </h2>

                    {conferences.length === 0 ? (
                        <p className="mt-4 text-c-muted">
                            Aucune conférence n'est encore publiée.
                        </p>
                    ) : (
                        <ul className="mt-6">
                            {conferences.map((conference) => (
                                <li
                                    key={conference.path}
                                    className="border-t border-c-line last:border-b"
                                >
                                    <Link
                                        href={conference.path}
                                        className="c-focus group grid gap-1 rounded-sm py-5 sm:grid-cols-[14rem_1fr_auto] sm:items-baseline sm:gap-6"
                                    >
                                        <span className="font-display text-2xl font-bold group-hover:text-c-accent-text">
                                            {conference.acronym}
                                        </span>
                                        <span>
                                            <span className="block font-medium">
                                                {conference.name}
                                            </span>
                                            <span className="text-c-muted">
                                                {conference.establishment.name}
                                            </span>
                                        </span>
                                        <span className="text-c-muted">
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
                    )}
                </section>
            </main>
        </div>
    );
}
