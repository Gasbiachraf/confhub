import { pageCount } from '@/lib/admin';
import { Head, Link } from '@inertiajs/react';
import { BookOpen, Download, FileArchive } from 'lucide-react';
import ProceedingsController from '@/actions/App/Http/Controllers/Admin/Editor/ProceedingsController';
import SubmissionsController from '@/actions/App/Http/Controllers/Admin/Editor/SubmissionsController';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';

type Paper = {
    id: number;
    number: number;
    title: string;
    pages: number | null;
    state: 'missing' | 'ready' | 'manual';
};

const states: Record<Paper['state'], { label: string; tone: string }> = {
    ready: { label: 'Prêt', tone: 'text-emerald-700 dark:text-emerald-400' },
    manual: {
        label: 'À insérer à la main',
        tone: 'text-amber-700 dark:text-amber-400',
    },
    missing: {
        label: 'Version finale manquante',
        tone: 'text-rose-700 dark:text-rose-400',
    },
};

export default function Proceedings({
    editor,
    accepted,
    papers,
}: {
    editor: EditorSummary;
    accepted: number;
    papers: Paper[];
}) {
    const url = (document: string) =>
        ProceedingsController.download.url({ conference: editor.id, document });
    const finals = papers.filter((paper) => paper.state !== 'missing').length;
    const manual = papers.filter((paper) => paper.state === 'manual').length;

    const downloads = [
        {
            document: 'abstracts',
            icon: BookOpen,
            title: 'Recueil des résumés (PDF)',
            detail: 'Titre, auteurs et résumé de chaque article accepté.',
            ready: accepted > 0,
        },
        {
            document: 'proceedings',
            icon: Download,
            title: 'Actes complets (PDF)',
            detail: `Couverture, sommaire et versions finales reçues (${finals} sur ${accepted}).`,
            ready: finals > 0,
        },
        {
            document: 'finals',
            icon: FileArchive,
            title: 'Versions finales (ZIP)',
            detail: 'Les PDF un par un, pour un éditeur.',
            ready: finals > 0,
        },
    ];

    return (
        <>
            <Head title={`Actes - ${editor.acronym}`} />
            <div className="grid gap-8">
                <div>
                    <h2 className="text-xl font-semibold">Actes</h2>
                    <p className="mt-1 max-w-[65ch] text-muted-foreground">
                        Les documents sont créés à partir des articles acceptés,
                        avec ce qui est disponible aujourd’hui.
                    </p>
                </div>

                <ul className="divide-y rounded-lg border">
                    {downloads.map(
                        ({ document, icon: Icon, title, detail, ready }) => (
                            <li
                                key={document}
                                className="flex flex-wrap items-center gap-4 p-4"
                            >
                                <Icon
                                    className="size-5 shrink-0 text-muted-foreground"
                                    aria-hidden="true"
                                />
                                <div className="min-w-52 flex-1">
                                    <p className="font-medium">{title}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {detail}
                                    </p>
                                </div>
                                {ready ? (
                                    <Button variant="outline" asChild>
                                        <a href={url(document)}>Télécharger</a>
                                    </Button>
                                ) : (
                                    <Button variant="outline" disabled>
                                        Pas encore prêt
                                    </Button>
                                )}
                            </li>
                        ),
                    )}
                </ul>

                {manual > 0 && (
                    <p className="max-w-[65ch] rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
                        {manual === 1
                            ? 'Un PDF utilise un format récent qui ne peut pas être inséré automatiquement.'
                            : `${manual} PDF utilisent un format récent qui ne peut pas être inséré automatiquement.`}{' '}
                        Une page de titre garde leur place dans les actes ;
                        prenez le fichier dans le ZIP, ou demandez à l’auteur un
                        PDF 1.4.
                    </p>
                )}

                {papers.length > 0 && (
                    <section aria-labelledby="papers" className="grid gap-3">
                        <h3 id="papers" className="text-lg font-semibold">
                            Articles acceptés
                        </h3>
                        <ul className="divide-y rounded-lg border">
                            {papers.map((paper) => (
                                <li
                                    key={paper.id}
                                    className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 text-sm"
                                >
                                    <Link
                                        href={SubmissionsController.show.url({
                                            conference: editor.id,
                                            submission: paper.id,
                                        })}
                                        className="min-w-52 flex-1 font-medium underline-offset-4 hover:underline"
                                    >
                                        n° {paper.number} · {paper.title}
                                    </Link>
                                    {paper.pages !== null && (
                                        <span className="text-muted-foreground">
                                            {pageCount(paper.pages)}
                                        </span>
                                    )}
                                    <span
                                        className={cn(
                                            'font-medium',
                                            states[paper.state].tone,
                                        )}
                                    >
                                        {states[paper.state].label}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </>
    );
}
