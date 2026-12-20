import { Link, usePage } from '@inertiajs/react';
import { Menu } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { dashboard, home, login, register } from '@/routes';
import { index as conferencesIndex } from '@/routes/conferences';

type NavLink = { label: string; href: string; page?: boolean };

/** Sections of the landing page are plain anchors; they work from any page. */
const links: NavLink[] = [
    { label: 'Fonctionnalités', href: '/#profils' },
    { label: 'Comment ça marche', href: '/#organisateurs' },
    { label: 'Conférences', href: conferencesIndex.url(), page: true },
    { label: 'Questions', href: '/#faq' },
];

/**
 * Frame of the platform's own public pages (landing page, conference
 * directory): brand, navigation, account links and footer. Uses the same
 * tokens as the conference sites, in the platform's teal.
 */
export default function PlatformLayout({
    children,
    transparentHeader = false,
}: {
    children: ReactNode;
    /** Lets the header sit over a dark hero image until the page scrolls. */
    transparentHeader?: boolean;
}) {
    const { auth, name } = usePage().props;
    const currentPath = usePage().url.split(/[?#]/)[0];
    const [menuOpen, setMenuOpen] = useState(false);

    const accountLinks = auth.user ? (
        <Link
            href={dashboard()}
            className="c-button c-focus min-h-10 px-4 text-sm"
        >
            Tableau de bord
        </Link>
    ) : (
        <>
            <Link
                href={login()}
                className="c-focus flex min-h-10 items-center rounded-md px-3 text-sm font-medium"
            >
                Se connecter
            </Link>
            <Link
                href={register()}
                className="c-button c-focus min-h-10 px-4 text-sm"
            >
                Créer un compte
            </Link>
        </>
    );

    return (
        <div className="conference-site flex min-h-screen flex-col bg-c-paper text-c-ink">
            <a
                href="#content"
                className="c-focus sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-c-surface focus:px-4 focus:py-2"
            >
                Aller au contenu
            </a>

            <header
                className={cn(
                    'z-40 w-full',
                    transparentHeader
                        ? 'absolute inset-x-0 top-0 text-white'
                        : 'sticky top-0 border-b border-c-line bg-c-paper/90 backdrop-blur',
                )}
            >
                <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
                    <Link
                        href={home()}
                        className="c-focus flex items-center gap-2 rounded-sm font-display text-lg font-bold tracking-tight"
                    >
                        <span
                            aria-hidden="true"
                            className={cn(
                                'grid size-8 place-items-center rounded-lg text-sm',
                                transparentHeader
                                    ? 'bg-white text-[#0F5B6E]'
                                    : 'bg-c-accent text-c-on-accent',
                            )}
                        >
                            {name.charAt(0)}
                        </span>
                        {name}
                    </Link>

                    <nav
                        aria-label="Principale"
                        className="ms-auto hidden lg:block"
                    >
                        <ul className="flex items-center gap-1">
                            {links.map((link) => {
                                const current =
                                    link.page && currentPath === link.href;

                                return (
                                    <li key={link.href}>
                                        <a
                                            href={link.href}
                                            aria-current={
                                                current ? 'page' : undefined
                                            }
                                            className={cn(
                                                'c-focus rounded-md px-3 py-2 text-sm',
                                                transparentHeader
                                                    ? 'text-white/85 hover:text-white'
                                                    : 'text-c-muted hover:text-c-ink',
                                                current &&
                                                    'font-semibold text-c-accent-text',
                                            )}
                                        >
                                            {link.label}
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    <div className="hidden items-center gap-1 lg:flex">
                        {accountLinks}
                    </div>

                    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                        <SheetTrigger asChild>
                            <button
                                type="button"
                                className="c-focus ms-auto flex h-11 items-center gap-2 rounded-md px-3 text-sm font-medium lg:hidden"
                            >
                                <Menu className="size-5" aria-hidden="true" />
                                Menu
                            </button>
                        </SheetTrigger>
                        <SheetContent
                            side="right"
                            className="conference-site border-c-line bg-c-paper text-c-ink"
                        >
                            <SheetHeader>
                                <SheetTitle className="text-start font-display text-xl font-bold text-c-ink">
                                    {name}
                                </SheetTitle>
                            </SheetHeader>
                            <nav aria-label="Principale" className="px-4">
                                <ul>
                                    {links.map((link) => (
                                        <li
                                            key={link.href}
                                            className="border-b border-c-line"
                                        >
                                            <a
                                                href={link.href}
                                                onClick={() =>
                                                    setMenuOpen(false)
                                                }
                                                className="c-focus block py-4 text-lg"
                                            >
                                                {link.label}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </nav>
                            <div className="flex flex-wrap items-center gap-2 px-4 pt-2">
                                {accountLinks}
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>
            </header>

            <main id="content" className="flex-1">
                {children}
            </main>

            <footer className="border-t border-c-line bg-c-surface">
                <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm sm:grid-cols-2 sm:px-6 lg:grid-cols-[2fr_1fr_1fr]">
                    <div>
                        <p className="font-display text-base font-bold">
                            {name}
                        </p>
                        <p className="mt-2 max-w-sm text-c-muted">
                            Le site de votre conférence scientifique et la
                            gestion de l'appel à communications, au même
                            endroit. Conçu au Maroc, en français, anglais et
                            arabe.
                        </p>
                    </div>
                    <div>
                        <p className="font-semibold">Plateforme</p>
                        <ul className="mt-3 grid gap-2 text-c-muted">
                            <li>
                                <Link
                                    href={conferencesIndex()}
                                    className="c-focus rounded-sm hover:text-c-ink"
                                >
                                    Toutes les conférences
                                </Link>
                            </li>
                            <li>
                                <a
                                    href="/#organisateurs"
                                    className="c-focus rounded-sm hover:text-c-ink"
                                >
                                    Pour les établissements
                                </a>
                            </li>
                            <li>
                                <a
                                    href="/#faq"
                                    className="c-focus rounded-sm hover:text-c-ink"
                                >
                                    Questions fréquentes
                                </a>
                            </li>
                        </ul>
                    </div>
                    <div>
                        <p className="font-semibold">Votre espace</p>
                        <ul className="mt-3 grid gap-2 text-c-muted">
                            {auth.user ? (
                                <li>
                                    <Link
                                        href={dashboard()}
                                        className="c-focus rounded-sm hover:text-c-ink"
                                    >
                                        Tableau de bord
                                    </Link>
                                </li>
                            ) : (
                                <>
                                    <li>
                                        <Link
                                            href={login()}
                                            className="c-focus rounded-sm hover:text-c-ink"
                                        >
                                            Se connecter
                                        </Link>
                                    </li>
                                    <li>
                                        <Link
                                            href={register()}
                                            className="c-focus rounded-sm hover:text-c-ink"
                                        >
                                            Créer un compte
                                        </Link>
                                    </li>
                                </>
                            )}
                        </ul>
                    </div>
                </div>
                <p className="mx-auto max-w-6xl border-t border-c-line px-4 py-5 text-xs text-c-muted sm:px-6">
                    Photos :{' '}
                    <a
                        href="https://www.pexels.com"
                        className="c-focus c-link rounded-sm"
                        rel="noreferrer"
                    >
                        Pexels
                    </a>
                    , licence libre.
                </p>
            </footer>
        </div>
    );
}
