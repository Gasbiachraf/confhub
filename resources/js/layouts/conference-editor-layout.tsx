import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Check, ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import CityController from '@/actions/App/Http/Controllers/Admin/Editor/CityController';
import CommitteesController from '@/actions/App/Http/Controllers/Admin/Editor/CommitteesController';
import DatesController from '@/actions/App/Http/Controllers/Admin/Editor/DatesController';
import FeesController from '@/actions/App/Http/Controllers/Admin/Editor/FeesController';
import GeneralController from '@/actions/App/Http/Controllers/Admin/Editor/GeneralController';
import ProgrammeController from '@/actions/App/Http/Controllers/Admin/Editor/ProgrammeController';
import PublicationController from '@/actions/App/Http/Controllers/Admin/Editor/PublicationController';
import TopicsController from '@/actions/App/Http/Controllers/Admin/Editor/TopicsController';
import { Button } from '@/components/ui/button';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import type { EditorSection, EditorSummary } from '@/types/admin';

const sections: {
    key: EditorSection;
    label: string;
    url: (id: number) => string;
}[] = [
    { key: 'general', label: 'Général', url: GeneralController.edit.url },
    { key: 'dates', label: 'Dates', url: DatesController.edit.url },
    { key: 'topics', label: 'Thèmes', url: TopicsController.edit.url },
    { key: 'fees', label: 'Frais', url: FeesController.edit.url },
    { key: 'committees', label: 'Comités', url: CommitteesController.edit.url },
    { key: 'programme', label: 'Programme', url: ProgrammeController.edit.url },
    { key: 'city', label: 'Ville', url: CityController.edit.url },
    {
        key: 'publication',
        label: 'Publication',
        url: PublicationController.edit.url,
    },
];

export function StatusBadge({ published }: { published: boolean }) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
                published
                    ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                    : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
            )}
        >
            <span
                aria-hidden="true"
                className={cn(
                    'size-1.5 rounded-full',
                    published ? 'bg-emerald-600' : 'bg-amber-600',
                )}
            />
            {published ? 'Publiée' : 'Brouillon'}
        </span>
    );
}

/**
 * Frame of the conference editor: which conference, its status, a link to
 * the site, and the sections. A section's mark shows whether its checklist
 * item is done; required ones that are missing are flagged.
 */
export default function ConferenceEditorLayout({
    children,
}: {
    children: ReactNode;
}) {
    const { editor } = usePage<{ editor: EditorSummary }>().props;
    const { isCurrentUrl } = useCurrentUrl();

    return (
        <div className="px-4 py-6 lg:px-6">
            <header className="mb-6 grid gap-3">
                <Link
                    href={dashboard()}
                    className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Mes conférences
                </Link>
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {editor.acronym}
                            </h1>
                            <StatusBadge published={editor.published} />
                        </div>
                        <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
                            {editor.name}
                        </p>
                    </div>
                    <Button variant="outline" asChild>
                        <a href={editor.path} target="_blank" rel="noreferrer">
                            {editor.published
                                ? 'Voir le site'
                                : 'Prévisualiser'}
                            <ExternalLink
                                className="size-4"
                                aria-hidden="true"
                            />
                            <span className="sr-only">(nouvel onglet)</span>
                        </a>
                    </Button>
                </div>
            </header>

            <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
                <nav
                    aria-label="Sections de la conférence"
                    className="-mx-4 border-b px-4 lg:mx-0 lg:w-48 lg:shrink-0 lg:border-0 lg:px-0"
                >
                    <ul className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:pb-0">
                        {sections.map((section) => {
                            const href = section.url(editor.id);
                            const current = isCurrentUrl(href);
                            const items = editor.checklist.filter(
                                (item) => item.section === section.key,
                            );
                            const missingRequired = items.some(
                                (item) => item.required && !item.done,
                            );
                            const done =
                                items.length > 0 &&
                                items.every((item) => item.done);

                            return (
                                <li key={section.key} className="shrink-0">
                                    <Link
                                        href={href}
                                        aria-current={
                                            current ? 'page' : undefined
                                        }
                                        className={cn(
                                            'flex h-9 items-center gap-2 rounded-md px-3 text-sm whitespace-nowrap focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                            current
                                                ? 'bg-muted font-medium text-foreground'
                                                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                                        )}
                                    >
                                        <span className="flex-1">
                                            {section.label}
                                        </span>
                                        {done && (
                                            <Check
                                                className="size-4 text-emerald-600"
                                                aria-label="complété"
                                            />
                                        )}
                                        {missingRequired && (
                                            <span
                                                className="size-2 rounded-full bg-amber-500"
                                                role="img"
                                                aria-label="requis pour publier"
                                            />
                                        )}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className="min-w-0 flex-1 lg:max-w-3xl">{children}</div>
            </div>
        </div>
    );
}
