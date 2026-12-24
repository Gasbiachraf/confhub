import { Head, Link, router, useForm } from '@inertiajs/react';
import { X } from 'lucide-react';
import ProgrammeController from '@/actions/App/Http/Controllers/Admin/Editor/ProgrammeController';
import ScheduleController from '@/actions/App/Http/Controllers/Admin/Editor/ScheduleController';
import { selectClassName, TextField } from '@/components/admin/field';
import { presentationLabels } from '@/components/submission-status';
import { Button } from '@/components/ui/button';
import { formatAdminDay } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';
import type { Presentation } from '@/types/submissions';

type Paper = {
    id: number;
    number: number;
    title: string;
    topic: string | null;
    presentation: Presentation | null;
};

type Session = {
    id: number;
    day: string;
    startsAt: string;
    endsAt: string;
    title: string | null;
    papers: Paper[];
};

function BuildForm({
    editor,
    waiting,
}: {
    editor: EditorSummary;
    waiting: number;
}) {
    const form = useForm({
        day: editor.startsOn,
        starts_at: '09:00',
        ends_at: '18:00',
        minutes: '15',
        per_session: '5',
        pause: '15',
    });
    const field = (
        name: keyof typeof form.data,
        label: string,
        type: 'date' | 'time' | 'number',
    ) => (
        <TextField
            id={name}
            label={label}
            type={type}
            min={type === 'date' ? editor.startsOn : undefined}
            max={type === 'date' ? editor.endsOn : undefined}
            value={form.data[name]}
            error={form.errors[name]}
            onChange={(event) => form.setData(name, event.target.value)}
        />
    );

    return (
        <form
            noValidate
            className="grid gap-4 rounded-lg border bg-card p-5"
            onSubmit={(event) => {
                event.preventDefault();
                form.post(ScheduleController.build.url(editor.id), {
                    preserveScroll: true,
                });
            }}
        >
            <div>
                <h3 className="font-semibold">Créer les sessions</h3>
                <p className="text-sm text-muted-foreground">
                    {waiting > 1
                        ? `Les ${waiting} articles sans session sont regroupés par session spéciale, puis par thème, dans des sessions qui se suivent.`
                        : 'L’article sans session est placé dans une nouvelle session, au premier moment libre.'}{' '}
                    Vous pourrez tout déplacer ensuite.
                </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
                {field('day', 'Jour', 'date')}
                {field('starts_at', 'De', 'time')}
                {field('ends_at', 'À', 'time')}
                {field('minutes', 'Minutes par article', 'number')}
                {field('per_session', 'Articles par session', 'number')}
                {field('pause', 'Pause entre sessions (min)', 'number')}
            </div>
            <Button
                type="submit"
                className="w-full sm:w-fit"
                disabled={form.processing}
            >
                Créer les sessions
            </Button>
        </form>
    );
}

function PaperLine({
    paper,
    current,
    sessions,
    editor,
}: {
    paper: Paper;
    current: number | null;
    sessions: Session[];
    editor: EditorSummary;
}) {
    const assign = (session: number | null) =>
        router.put(
            ScheduleController.assign.url({
                conference: editor.id,
                submission: paper.id,
            }),
            { session_id: session },
            { preserveScroll: true },
        );

    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
            <div className="min-w-60 flex-1 text-sm">
                <p className="font-medium">
                    n° {paper.number} · {paper.title}
                </p>
                <p className="text-muted-foreground">
                    {[
                        paper.topic,
                        paper.presentation &&
                            presentationLabels[paper.presentation],
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </p>
            </div>
            {sessions.length > 0 && (
                <select
                    aria-label={`Session de l’article n° ${paper.number}`}
                    className={cn(selectClassName, 'w-56')}
                    value={current ?? ''}
                    onChange={(event) =>
                        assign(Number(event.target.value) || null)
                    }
                >
                    <option value="">Sans session</option>
                    {sessions.map((session) => (
                        <option key={session.id} value={session.id}>
                            {formatAdminDay(session.day, {
                                day: 'numeric',
                                month: 'short',
                            })}
                            , {session.startsAt} · {session.title}
                        </option>
                    ))}
                </select>
            )}
            {current !== null && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Retirer l’article n° ${paper.number} de la session`}
                    onClick={() => assign(null)}
                >
                    <X className="size-4" aria-hidden="true" />
                </Button>
            )}
        </li>
    );
}

export default function Schedule({
    editor,
    waiting,
    sessions,
}: {
    editor: EditorSummary;
    waiting: Paper[];
    sessions: Session[];
}) {
    return (
        <>
            <Head title={`Répartition - ${editor.acronym}`} />
            <div className="grid gap-8">
                <div>
                    <h2 className="text-xl font-semibold">Répartition</h2>
                    <p className="mt-1 max-w-[65ch] text-muted-foreground">
                        Placez les articles acceptés dans les sessions. Ils
                        apparaissent aussitôt dans le programme du site.
                    </p>
                </div>

                {waiting.length === 0 && sessions.length === 0 && (
                    <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                        Aucun article accepté pour l’instant.
                    </p>
                )}

                {waiting.length > 0 && (
                    <>
                        <BuildForm editor={editor} waiting={waiting.length} />
                        <section
                            aria-labelledby="waiting"
                            className="grid gap-3"
                        >
                            <h3 id="waiting" className="text-lg font-semibold">
                                À placer ({waiting.length})
                            </h3>
                            <ul className="divide-y rounded-lg border">
                                {waiting.map((paper) => (
                                    <PaperLine
                                        key={paper.id}
                                        paper={paper}
                                        current={null}
                                        sessions={sessions}
                                        editor={editor}
                                    />
                                ))}
                            </ul>
                        </section>
                    </>
                )}

                {sessions.length > 0 && (
                    <section aria-labelledby="sessions" className="grid gap-4">
                        <div className="flex flex-wrap items-end justify-between gap-2">
                            <h3 id="sessions" className="text-lg font-semibold">
                                Sessions
                            </h3>
                            <Link
                                href={ProgrammeController.edit.url(editor.id)}
                                className="text-sm font-medium underline underline-offset-4"
                            >
                                Changer les titres, salles et horaires
                            </Link>
                        </div>
                        {sessions.map((session) => (
                            <article
                                key={session.id}
                                className="rounded-lg border"
                            >
                                <h4 className="border-b bg-muted/40 p-3 font-medium">
                                    {session.title}
                                    <span className="block text-sm font-normal text-muted-foreground">
                                        {formatAdminDay(session.day)},{' '}
                                        {session.startsAt} à {session.endsAt}
                                    </span>
                                </h4>
                                {session.papers.length === 0 ? (
                                    <p className="p-3 text-sm text-muted-foreground">
                                        Aucun article.
                                    </p>
                                ) : (
                                    <ul className="divide-y">
                                        {session.papers.map((paper) => (
                                            <PaperLine
                                                key={paper.id}
                                                paper={paper}
                                                current={session.id}
                                                sessions={sessions}
                                                editor={editor}
                                            />
                                        ))}
                                    </ul>
                                )}
                            </article>
                        ))}
                    </section>
                )}
            </div>
        </>
    );
}
