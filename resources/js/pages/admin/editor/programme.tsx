import { Head, useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import ProgrammeController from '@/actions/App/Http/Controllers/Admin/Editor/ProgrammeController';
import EditorForm from '@/components/admin/editor-form';
import { Field, selectClassName, TextField } from '@/components/admin/field';
import ListRow from '@/components/admin/list-row';
import TranslatableField from '@/components/admin/translatable-field';
import { Button } from '@/components/ui/button';
import { daysBetween, formatAdminDay, newRowKey } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { EditorSummary, FormErrors, Translations } from '@/types/admin';
import type { ProgrammeSession } from '@/types/conference';

type SessionType = ProgrammeSession['type'];
type Session = {
    _key: string;
    id: number | null;
    day: string;
    starts_at: string;
    ends_at: string;
    type: SessionType;
    title: Translations;
    speaker: string | null;
    location: Translations;
    description: Translations;
};

const sessionTypes: { key: SessionType; label: string }[] = [
    { key: 'session', label: 'Session' },
    { key: 'keynote', label: 'Conférence plénière' },
    { key: 'workshop', label: 'Atelier' },
    { key: 'ceremony', label: 'Événement' },
    { key: 'break', label: 'Pause' },
];

/** "10:30" + 60 -> "11:30", capped at 23:59. */
function addMinutes(time: string, minutes: number): string {
    const [hours, mins] = time.split(':').map(Number);
    const total = Math.min(hours * 60 + mins + minutes, 23 * 60 + 59);

    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function ProgrammeForm({
    editor,
    initial,
}: {
    editor: EditorSummary;
    initial: Session[];
}) {
    const form = useForm<{ sessions: Session[] }>({ sessions: initial });
    const errors = form.errors as FormErrors;
    const sessions = form.data.sessions;
    const days = daysBetween(editor.startsOn, editor.endsOn);
    const [day, setDay] = useState(days[0]);

    const update = (index: number, patch: Partial<Session>) =>
        form.setData(
            'sessions',
            sessions.map((session, i) =>
                i === index ? { ...session, ...patch } : session,
            ),
        );

    const ofDay = sessions
        .map((session, index) => ({ session, index }))
        .filter(({ session }) => session.day === day);

    const errorsOnDay = (target: string) =>
        sessions.some(
            (session, index) =>
                session.day === target &&
                Object.keys(errors).some((key) =>
                    key.startsWith(`sessions.${index}.`),
                ),
        );

    const addSession = () => {
        const last = ofDay.at(-1)?.session;
        const start = last?.ends_at ?? '09:00';

        form.setData('sessions', [
            ...sessions,
            {
                _key: newRowKey(),
                id: null,
                day,
                starts_at: start,
                ends_at: addMinutes(start, 60),
                type: 'session',
                title: {},
                speaker: '',
                location: {},
                description: {},
            },
        ]);
    };

    return (
        <EditorForm
            title="Programme"
            description="Les sessions, jour par jour. Sur le site, elles sont classées par heure de début. Le programme est facultatif pour publier : le site indique qu’il sera bientôt disponible."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            onSubmit={() =>
                form.put(ProgrammeController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            <div
                role="tablist"
                aria-label="Jours"
                className="flex gap-2 overflow-x-auto pb-1"
            >
                {days.map((item) => {
                    const count = sessions.filter(
                        (session) => session.day === item,
                    ).length;

                    return (
                        <button
                            key={item}
                            type="button"
                            role="tab"
                            aria-selected={item === day}
                            onClick={() => setDay(item)}
                            className={cn(
                                'flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm capitalize focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                item === day
                                    ? 'border-primary bg-primary text-primary-foreground'
                                    : 'hover:bg-muted',
                            )}
                        >
                            {formatAdminDay(item, {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short',
                            })}
                            <span className="text-xs opacity-75">{count}</span>
                            {errorsOnDay(item) && (
                                <span
                                    className="size-2 rounded-full bg-red-500"
                                    role="img"
                                    aria-label="erreurs à corriger"
                                />
                            )}
                        </button>
                    );
                })}
            </div>

            <div role="tabpanel" className="grid gap-3">
                {ofDay.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                        Aucune session ce jour-là.
                    </p>
                ) : (
                    <ol className="grid gap-3">
                        {ofDay.map(({ session, index }) => {
                            const path = `sessions.${index}`;

                            return (
                                <ListRow
                                    key={session._key}
                                    title={`${session.starts_at} – ${session.ends_at}`}
                                    index={index}
                                    count={sessions.length}
                                    reorderable={false}
                                    onRemove={() =>
                                        form.setData(
                                            'sessions',
                                            sessions.filter(
                                                (_, i) => i !== index,
                                            ),
                                        )
                                    }
                                >
                                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                                        <Field
                                            id={`${session._key}-day`}
                                            label="Jour"
                                            error={errors[`${path}.day`]}
                                        >
                                            <select
                                                id={`${session._key}-day`}
                                                className={cn(
                                                    selectClassName,
                                                    'capitalize',
                                                )}
                                                value={session.day}
                                                onChange={(event) =>
                                                    update(index, {
                                                        day: event.target.value,
                                                    })
                                                }
                                            >
                                                {days.map((item) => (
                                                    <option
                                                        key={item}
                                                        value={item}
                                                    >
                                                        {formatAdminDay(item, {
                                                            weekday: 'short',
                                                            day: 'numeric',
                                                            month: 'short',
                                                        })}
                                                    </option>
                                                ))}
                                            </select>
                                        </Field>
                                        <Field
                                            id={`${session._key}-type`}
                                            label="Type"
                                            error={errors[`${path}.type`]}
                                        >
                                            <select
                                                id={`${session._key}-type`}
                                                className={selectClassName}
                                                value={session.type}
                                                onChange={(event) =>
                                                    update(index, {
                                                        type: event.target
                                                            .value as SessionType,
                                                    })
                                                }
                                            >
                                                {sessionTypes.map((type) => (
                                                    <option
                                                        key={type.key}
                                                        value={type.key}
                                                    >
                                                        {type.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </Field>
                                        <TextField
                                            id={`${session._key}-start`}
                                            type="time"
                                            label="Début"
                                            value={session.starts_at}
                                            error={errors[`${path}.starts_at`]}
                                            onChange={(event) =>
                                                update(index, {
                                                    starts_at:
                                                        event.target.value,
                                                })
                                            }
                                        />
                                        <TextField
                                            id={`${session._key}-end`}
                                            type="time"
                                            label="Fin"
                                            value={session.ends_at}
                                            error={errors[`${path}.ends_at`]}
                                            onChange={(event) =>
                                                update(index, {
                                                    ends_at: event.target.value,
                                                })
                                            }
                                        />
                                    </div>
                                    <TranslatableField
                                        id={`${session._key}-title`}
                                        label="Titre"
                                        required
                                        inline
                                        value={session.title}
                                        onChange={(title) =>
                                            update(index, { title })
                                        }
                                        locales={editor.locales}
                                        mainLocale={editor.defaultLocale}
                                        errors={errors}
                                        errorKey={`${path}.title`}
                                    />
                                    {session.type !== 'break' && (
                                        <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
                                            <TextField
                                                id={`${session._key}-speaker`}
                                                label="Intervenant"
                                                optional
                                                value={session.speaker ?? ''}
                                                error={
                                                    errors[`${path}.speaker`]
                                                }
                                                onChange={(event) =>
                                                    update(index, {
                                                        speaker:
                                                            event.target.value,
                                                    })
                                                }
                                            />
                                            <TranslatableField
                                                id={`${session._key}-location`}
                                                label="Salle"
                                                inline
                                                value={session.location}
                                                onChange={(location) =>
                                                    update(index, { location })
                                                }
                                                locales={editor.locales}
                                                mainLocale={
                                                    editor.defaultLocale
                                                }
                                                errors={errors}
                                                errorKey={`${path}.location`}
                                            />
                                        </div>
                                    )}
                                </ListRow>
                            );
                        })}
                    </ol>
                )}

                <Button
                    type="button"
                    variant="outline"
                    className="w-fit"
                    onClick={addSession}
                >
                    <Plus className="size-4" aria-hidden="true" />
                    Ajouter une session le{' '}
                    {formatAdminDay(day, {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                    })}
                </Button>
            </div>
        </EditorForm>
    );
}

export default function Programme({
    editor,
    sessions,
}: {
    editor: EditorSummary;
    sessions: Omit<Session, '_key'>[];
}) {
    const initial = sessions.map((session) => ({
        ...session,
        _key: `id-${session.id}`,
    }));

    return (
        <>
            <Head title={`Programme - ${editor.acronym}`} />
            <ProgrammeForm
                key={JSON.stringify(sessions)}
                editor={editor}
                initial={initial}
            />
        </>
    );
}
