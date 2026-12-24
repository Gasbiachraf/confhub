import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Check, ExternalLink } from 'lucide-react';
import { Fragment, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import CertificatesController from '@/actions/App/Http/Controllers/Admin/Editor/CertificatesController';
import CityController from '@/actions/App/Http/Controllers/Admin/Editor/CityController';
import CommitteesController from '@/actions/App/Http/Controllers/Admin/Editor/CommitteesController';
import DatesController from '@/actions/App/Http/Controllers/Admin/Editor/DatesController';
import EmailsController from '@/actions/App/Http/Controllers/Admin/Editor/EmailsController';
import FeesController from '@/actions/App/Http/Controllers/Admin/Editor/FeesController';
import GeneralController from '@/actions/App/Http/Controllers/Admin/Editor/GeneralController';
import HighlightsController from '@/actions/App/Http/Controllers/Admin/Editor/HighlightsController';
import ProceedingsController from '@/actions/App/Http/Controllers/Admin/Editor/ProceedingsController';
import ProgrammeController from '@/actions/App/Http/Controllers/Admin/Editor/ProgrammeController';
import PublicationController from '@/actions/App/Http/Controllers/Admin/Editor/PublicationController';
import RegistrationsController from '@/actions/App/Http/Controllers/Admin/Editor/RegistrationsController';
import ReviewersController from '@/actions/App/Http/Controllers/Admin/Editor/ReviewersController';
import RulesController from '@/actions/App/Http/Controllers/Admin/Editor/RulesController';
import ScheduleController from '@/actions/App/Http/Controllers/Admin/Editor/ScheduleController';
import SubmissionsController from '@/actions/App/Http/Controllers/Admin/Editor/SubmissionsController';
import TeamController from '@/actions/App/Http/Controllers/Admin/Editor/TeamController';
import TopicsController from '@/actions/App/Http/Controllers/Admin/Editor/TopicsController';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import type { EditorSection, EditorSummary } from '@/types/admin';

type Section = {
    key: EditorSection;
    label: string;
    url: (id: number) => string;
};

type Group = { label: string; sections: Section[] };

const groups: Group[] = [
    {
        label: 'Site',
        sections: [
            {
                key: 'general',
                label: 'Général',
                url: (id) => GeneralController.edit.url(id),
            },
            {
                key: 'dates',
                label: 'Dates',
                url: (id) => DatesController.edit.url(id),
            },
            {
                key: 'topics',
                label: 'Thèmes',
                url: (id) => TopicsController.edit.url(id),
            },
            {
                key: 'highlights',
                label: 'Invités et partenaires',
                url: (id) => HighlightsController.edit.url(id),
            },
            {
                key: 'committees',
                label: 'Comités',
                url: (id) => CommitteesController.edit.url(id),
            },
            {
                key: 'fees',
                label: 'Frais',
                url: (id) => FeesController.edit.url(id),
            },
            {
                key: 'programme',
                label: 'Programme',
                url: (id) => ProgrammeController.edit.url(id),
            },
            {
                key: 'city',
                label: 'Ville',
                url: (id) => CityController.edit.url(id),
            },
            {
                key: 'publication',
                label: 'Publication',
                url: (id) => PublicationController.edit.url(id),
            },
        ],
    },
    {
        label: 'Évaluation',
        sections: [
            {
                key: 'rules',
                label: 'Règles des articles',
                url: (id) => RulesController.edit.url(id),
            },
            {
                key: 'submissions',
                label: 'Soumissions',
                url: (id) => SubmissionsController.index.url(id),
            },
            {
                key: 'reviewers',
                label: 'Comité de lecture',
                url: (id) => ReviewersController.edit.url(id),
            },
        ],
    },
    {
        label: 'Organisation',
        sections: [
            {
                key: 'registrations',
                label: 'Inscriptions',
                url: (id) => RegistrationsController.index.url(id),
            },
            {
                key: 'schedule',
                label: 'Répartition',
                url: (id) => ScheduleController.edit.url(id),
            },
            {
                key: 'emails',
                label: 'E-mails',
                url: (id) => EmailsController.edit.url(id),
            },
            {
                key: 'certificates',
                label: 'Attestations',
                url: (id) => CertificatesController.edit.url(id),
            },
            {
                key: 'proceedings',
                label: 'Actes',
                url: (id) => ProceedingsController.edit.url(id),
            },
            {
                key: 'team',
                label: 'Équipe',
                url: (id) => TeamController.edit.url(id),
            },
        ],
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

/** A count of things waiting for the organisers, next to a section's name. */
function Waiting({ count, label }: { count: number; label: string }) {
    return count > 0 ? (
        <span className="rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground tabular-nums">
            {count}
            <span className="sr-only"> {label}</span>
        </span>
    ) : null;
}

/** One section's link. The mark shows whether its checklist item is done. */
function SectionLink({
    section,
    editor,
    currentPath,
}: {
    section: Section;
    editor: EditorSummary;
    currentPath: string;
}) {
    const href = section.url(editor.id);
    // Paper pages live under the submissions list.
    const current = currentPath === href || currentPath.startsWith(`${href}/`);
    const items = editor.checklist.filter(
        (item) => item.section === section.key,
    );
    const missingRequired = items.some((item) => item.required && !item.done);
    const done = items.length > 0 && items.every((item) => item.done);

    return (
        <Link
            href={href}
            aria-current={current ? 'page' : undefined}
            className={cn(
                'flex h-9 items-center gap-2 rounded-md px-3 text-sm whitespace-nowrap focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                current
                    ? 'bg-muted font-medium text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
            )}
        >
            <span className="flex-1">{section.label}</span>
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
            {section.key === 'submissions' && (
                <Waiting
                    count={editor.openSubmissions}
                    label="en attente de décision"
                />
            )}
            {section.key === 'registrations' && (
                <Waiting
                    count={editor.pendingRegistrations}
                    label="à vérifier"
                />
            )}
        </Link>
    );
}

/**
 * Frame of the conference editor: which conference, its status, a link to
 * the site, and the sections grouped by the moment they are used.
 */
export default function ConferenceEditorLayout({
    children,
}: {
    children: ReactNode;
}) {
    const { editor } = usePage<{ editor: EditorSummary }>().props;
    const currentPath = usePage().url.split('?')[0];
    const navList = useRef<HTMLUListElement>(null);

    // On phones the sections scroll sideways: keep the current one in view.
    useEffect(() => {
        const list = navList.current;
        const current = list?.querySelector<HTMLElement>(
            '[aria-current="page"]',
        );

        if (list && current && list.scrollWidth > list.clientWidth) {
            const item = current.getBoundingClientRect();
            const box = list.getBoundingClientRect();
            list.scrollLeft +=
                item.left - box.left - (box.width - item.width) / 2;
        }
    }, [currentPath]);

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
                    className="-mx-4 border-b px-4 lg:mx-0 lg:w-52 lg:shrink-0 lg:border-0 lg:px-0"
                >
                    <ul
                        ref={navList}
                        className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:pb-0"
                    >
                        {groups.map((group, index) => (
                            <Fragment key={group.label}>
                                {index > 0 && (
                                    <li
                                        aria-hidden="true"
                                        className="mx-1 w-px shrink-0 bg-border lg:hidden"
                                    />
                                )}
                                <li
                                    aria-hidden="true"
                                    className={cn(
                                        'hidden px-3 pb-1 text-xs font-medium tracking-wide text-muted-foreground uppercase lg:block',
                                        index > 0 && 'pt-5',
                                    )}
                                >
                                    {group.label}
                                </li>
                                {group.sections
                                    .filter(
                                        (section) =>
                                            section.key !== 'team' ||
                                            editor.canManageTeam,
                                    )
                                    .map((section) => (
                                        <li
                                            key={section.key}
                                            className="shrink-0"
                                        >
                                            <SectionLink
                                                section={section}
                                                editor={editor}
                                                currentPath={currentPath}
                                            />
                                        </li>
                                    ))}
                            </Fragment>
                        ))}
                    </ul>
                </nav>

                <div className="min-w-0 flex-1 lg:max-w-3xl">{children}</div>
            </div>
        </div>
    );
}
