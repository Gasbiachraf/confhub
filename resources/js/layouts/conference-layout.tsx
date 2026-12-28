import { Link, usePage } from '@inertiajs/react';
import { Menu } from 'lucide-react';
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { PartnersStrip } from '@/components/conference/partners';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { localeNames, readableOn, useConference, useT } from '@/lib/conference';
import type { MessageKey } from '@/lib/conference';
import { cn } from '@/lib/utils';
import type { ConferenceSummary } from '@/types/conference';

/** Pages with nothing to show yet stay out of the menu. */
const sections: {
    slug: string;
    label: MessageKey;
    shown?: (conference: ConferenceSummary) => boolean;
}[] = [
    { slug: '', label: 'nav.home' },
    {
        slug: '/speakers',
        label: 'nav.speakers',
        shown: (conference) => conference.hasSpeakers,
    },
    { slug: '/programme', label: 'nav.programme' },
    { slug: '/fees', label: 'nav.fees' },
    {
        slug: '/guidelines',
        label: 'nav.guidelines',
        shown: (conference) => conference.hasGuidelines,
    },
    { slug: '/committees', label: 'nav.committees' },
    { slug: '/city', label: 'nav.city' },
];

export default function ConferenceLayout({
    children,
}: {
    children: ReactNode;
}) {
    const conference = useConference();
    const t = useT();
    const currentPath = usePage().url.split('?')[0].replace(/\/$/, '');
    const [menuOpen, setMenuOpen] = useState(false);

    const theme = {
        '--c-accent': conference.accentColor,
        '--c-on-accent': readableOn(conference.accentColor),
    } as CSSProperties;

    const links = sections
        .filter((section) => section.shown?.(conference) ?? true)
        .map((section) => ({
            href: conference.path + section.slug,
            label: t(section.label),
            current: currentPath === conference.path + section.slug,
        }));

    const signedIn = Boolean(
        (usePage().props.auth as { user: unknown } | undefined)?.user,
    );
    const authorLinks = (
        <>
            {signedIn && (
                <Link
                    href={`${conference.path}/submissions`}
                    onClick={() => setMenuOpen(false)}
                    aria-current={
                        currentPath.startsWith(`${conference.path}/submissions`)
                            ? 'page'
                            : undefined
                    }
                    className="c-focus rounded-md px-3 py-2 text-sm whitespace-nowrap text-c-muted hover:text-c-ink aria-[current=page]:font-semibold aria-[current=page]:text-c-accent-text"
                >
                    {t('nav.mySubmissions')}
                </Link>
            )}
            {conference.registrationOpen && (
                <Link
                    href={`${conference.path}/register`}
                    onClick={() => setMenuOpen(false)}
                    aria-current={
                        currentPath === `${conference.path}/register`
                            ? 'page'
                            : undefined
                    }
                    className={
                        conference.submissionsOpen
                            ? 'c-button-quiet c-focus min-h-9 px-4 text-sm whitespace-nowrap'
                            : 'c-button c-focus min-h-9 px-4 text-sm whitespace-nowrap'
                    }
                >
                    {t('nav.register')}
                </Link>
            )}
            {conference.submissionsOpen && (
                <Link
                    href={`${conference.path}/submit`}
                    onClick={() => setMenuOpen(false)}
                    className="c-button c-focus min-h-9 px-4 text-sm whitespace-nowrap"
                >
                    {t('nav.submit')}
                </Link>
            )}
        </>
    );

    // Codes in the crowded desktop header, full names in the menu.
    const languages = (short: boolean) =>
        conference.locales.length > 1 && (
            <ul className="flex flex-wrap gap-1" aria-label={t('nav.language')}>
                {conference.locales.map((locale) => (
                    <li key={locale}>
                        {/* A full page load: the server sets lang and dir on <html>. */}
                        <a
                            href={`${currentPath || '/'}?lang=${locale}`}
                            lang={locale}
                            aria-current={
                                locale === conference.locale
                                    ? 'true'
                                    : undefined
                            }
                            aria-label={localeNames[locale]}
                            className={cn(
                                'c-focus block rounded-full py-1.5 text-sm',
                                short ? 'px-2 uppercase' : 'px-3',
                                locale === conference.locale
                                    ? 'bg-c-ink text-c-paper'
                                    : 'text-c-muted hover:text-c-ink',
                            )}
                        >
                            {short ? locale : localeNames[locale]}
                        </a>
                    </li>
                ))}
            </ul>
        );

    return (
        <div
            className="conference-site flex min-h-screen flex-col bg-c-paper text-c-ink"
            style={theme}
        >
            <a
                href="#content"
                className="c-focus sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-c-surface focus:px-4 focus:py-2"
            >
                {t('nav.skip')}
            </a>

            {!conference.published && (
                <p className="bg-c-mark px-4 py-2 text-center text-sm font-medium text-[#13222B]">
                    {t('draft.banner')}
                </p>
            )}

            <header className="sticky top-0 z-40 border-b border-c-line bg-c-paper/90 backdrop-blur">
                <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6">
                    <Link
                        href={conference.path}
                        className="c-focus rounded-sm font-display text-lg font-bold tracking-tight"
                    >
                        {conference.acronym}
                    </Link>

                    <nav className="ms-auto hidden xl:block">
                        <ul className="flex items-center gap-1">
                            {links.map((link) => (
                                <li key={link.href}>
                                    <Link
                                        href={link.href}
                                        aria-current={
                                            link.current ? 'page' : undefined
                                        }
                                        className={cn(
                                            'c-focus block rounded-md px-2.5 py-2 text-sm whitespace-nowrap',
                                            link.current
                                                ? 'font-semibold text-c-accent-text'
                                                : 'text-c-muted hover:text-c-ink',
                                        )}
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    <div className="hidden items-center gap-1 xl:flex">
                        {authorLinks}
                    </div>

                    <div className="hidden xl:block">{languages(true)}</div>

                    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                        <SheetTrigger asChild>
                            <button
                                type="button"
                                className="c-focus ms-auto flex h-11 items-center gap-2 rounded-md px-3 text-sm font-medium xl:hidden"
                            >
                                <Menu className="size-5" aria-hidden="true" />
                                {t('nav.menu')}
                            </button>
                        </SheetTrigger>
                        <SheetContent
                            side={
                                conference.direction === 'rtl'
                                    ? 'left'
                                    : 'right'
                            }
                            className="conference-site border-c-line bg-c-paper text-c-ink"
                            style={theme}
                        >
                            <SheetHeader>
                                <SheetTitle className="text-start font-display text-xl font-bold text-c-ink">
                                    {conference.acronym}
                                </SheetTitle>
                            </SheetHeader>
                            <nav className="px-4">
                                <ul>
                                    {links.map((link) => (
                                        <li
                                            key={link.href}
                                            className="border-b border-c-line"
                                        >
                                            <Link
                                                href={link.href}
                                                onClick={() =>
                                                    setMenuOpen(false)
                                                }
                                                aria-current={
                                                    link.current
                                                        ? 'page'
                                                        : undefined
                                                }
                                                className={cn(
                                                    'c-focus block py-4 text-lg',
                                                    link.current &&
                                                        'font-semibold text-c-accent-text',
                                                )}
                                            >
                                                {link.label}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                            <div className="flex flex-wrap items-center gap-2 px-4 pt-2">
                                {authorLinks}
                            </div>
                            <div className="mt-auto px-4 pb-6">
                                {languages(false)}
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>
            </header>

            <main id="content" className="flex-1">
                {children}
            </main>

            {/* The home page has its own, larger section. */}
            {currentPath !== conference.path && <PartnersStrip />}

            <footer className="mt-16 border-t border-c-line">
                <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm sm:grid-cols-2 sm:px-6">
                    <div>
                        <p className="font-display text-base font-bold">
                            {conference.acronym}
                        </p>
                        <p className="mt-1 max-w-sm text-c-muted">
                            {conference.name}
                        </p>
                    </div>
                    <dl className="grid gap-3 sm:justify-self-end">
                        <div>
                            <dt className="text-c-muted">
                                {t('footer.organisedBy')}
                            </dt>
                            <dd className="font-medium">
                                {conference.establishment.name}
                            </dd>
                        </div>
                        {conference.contactEmail && (
                            <div>
                                <dt className="text-c-muted">
                                    {t('footer.contact')}
                                </dt>
                                <dd>
                                    <a
                                        href={`mailto:${conference.contactEmail}`}
                                        className="c-focus c-link rounded-sm font-medium"
                                    >
                                        {conference.contactEmail}
                                    </a>
                                </dd>
                            </div>
                        )}
                    </dl>
                </div>
            </footer>
        </div>
    );
}
