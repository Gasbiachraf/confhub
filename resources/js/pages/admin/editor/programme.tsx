import { Head, useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import ProgrammeController from '@/actions/App/Http/Controllers/Admin/Editor/ProgrammeController';
import EditorForm from '@/components/admin/editor-form';
import { Field, selectClassName, TextField } from '@/components/admin/field';
import ListRow from '@/components/admin/list-row';
import ListSection from '@/components/admin/list-section';
import TranslatableField from '@/components/admin/translatable-field';
import { Button } from '@/components/ui/button';
import { daysBetween, formatAdminDay, move, newRowKey } from '@/lib/admin';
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
    special_session_id: number | null;
    title: Translations;
    speaker: string | null;
    location: Translations;
    description: Translations;
};

type SpecialRow = {
    _key: string;
    id: number | null;
    title: Translations;
    description: Translations;
    chair: string | null;
    chair_affiliation: string | null;
    contact_email: string | null;
};
type ProgrammeData = { special_sessions: SpecialRow[]; sessions: Session[] };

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
    initial: ProgrammeData;
}) {
    const form = useForm<ProgrammeData>(initial);
    const errors = form.errors as FormErrors;
    const { sessions, special_sessions: specials } = form.data;
    const shared = {
        locales: editor.locales,
        mainLocale: editor.defaultLocale,
        errors,
    };
    const days = daysBetween(editor.startsOn, editor.endsOn);
    const [day, setDay] = useState(days[0]);

    const update = (index: number, patch: Partial<Session>) =>
        form.setData(
            'sessions',
            sessions.map((session, i) =>
                i === index ? { ...session, ...patch } : session,
            ),
        );

    const updateSpecial = (index: number, patch: Partial<SpecialRow>) =>
        form.setData(
            'special_sessions',
            specials.map((special, i) =>
                i === index ? { ...special, ...patch } : special,
            ),
        );

    // The slots of a removed special session stay, as ordinary sessions.
    const removeSpecial = (index: number) => {
        const { id } = specials[index];

        form.setData({
            special_sessions: specials.filter((_, i) => i !== index),
            sessions: sessions.map((session) =>
                id !== null && session.special_session_id === id
                    ? { ...session, special_session_id: null }
                    : session,
            ),
        });
    };

    /** Fills what is still empty, so the title is not typed twice. */
    const linkSpecial = (index: number, id: number | null) => {
        const special = specials.find((item) => item.id === id);
        const session = sessions[index];
        const untitled = !Object.values(session.title).some(Boolean);

        update(index, {
            special_session_id: id,
            ...(special && untitled ? { title: special.title } : {}),
            ...(special && !session.speaker ? { speaker: special.chair } : {}),
        });
    };
    const savedSpecials = specials.filter((special) => special.id !== null);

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
                special_session_id: null,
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
            description="Les sessions spéciales et les ateliers, puis le déroulé jour par jour, classé par heure de début sur le site. Le programme est facultatif pour publier : le site indique qu’il sera bientôt disponible."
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
            <ListSection
                id="special-sessions"
                title="Sessions spéciales"
                intro="Présentées sur la page Programme. Les auteurs peuvent y rattacher leur article. Une fois enregistrées, placez-les dans le déroulé ci-dessous. Pour un atelier simple, ajoutez une session de type « Atelier »."
                addLabel="Ajouter une session spéciale"
                onAdd={() =>
                    form.setData('special_sessions', [
                        ...specials,
                        {
                            _key: newRowKey(),
                            id: null,
                            title: {},
                            description: {},
                            chair: '',
                            chair_affiliation: '',
                            contact_email: '',
                        },
                    ])
                }
            >
                {specials.map((session, index) => {
                    const path = `special_sessions.${index}`;

                    return (
                        <ListRow
                            key={session._key}
                            title={
                                session.title[editor.defaultLocale] ||
                                `Session spéciale ${index + 1}`
                            }
                            index={index}
                            count={specials.length}
                            onMove={(offset) =>
                                form.setData(
                                    'special_sessions',
                                    move(specials, index, offset),
                                )
                            }
                            onRemove={() => removeSpecial(index)}
                        >
                            <TranslatableField
                                {...shared}
                                id={`${session._key}-title`}
                                label="Titre"
                                required
                                inline
                                value={session.title}
                                onChange={(title) =>
                                    updateSpecial(index, { title })
                                }
                                errorKey={`${path}.title`}
                            />
                            <TranslatableField
                                {...shared}
                                id={`${session._key}-description`}
                                label="Description"
                                multiline
                                value={session.description}
                                onChange={(description) =>
                                    updateSpecial(index, { description })
                                }
                                errorKey={`${path}.description`}
                            />
                            <div className="grid gap-4 sm:grid-cols-3">
                                <TextField
                                    id={`${session._key}-chair`}
                                    label="Responsables"
                                    optional
                                    value={session.chair ?? ''}
                                    error={errors[`${path}.chair`]}
                                    onChange={(event) =>
                                        updateSpecial(index, {
                                            chair: event.target.value,
                                        })
                                    }
                                />
                                <TextField
                                    id={`${session._key}-affiliation`}
                                    label="Affiliation"
                                    optional
                                    value={session.chair_affiliation ?? ''}
                                    error={errors[`${path}.chair_affiliation`]}
                                    onChange={(event) =>
                                        updateSpecial(index, {
                                            chair_affiliation:
                                                event.target.value,
                                        })
                                    }
                                />
                                <TextField
                                    id={`${session._key}-email`}
                                    label="E-mail de contact"
                                    type="email"
                                    optional
                                    value={session.contact_email ?? ''}
                                    error={errors[`${path}.contact_email`]}
                                    onChange={(event) =>
                                        updateSpecial(index, {
                                            contact_email: event.target.value,
                                        })
                                    }
                                />
                            </div>
                        </ListRow>
                    );
                })}
            </ListSection>

            <h3 className="border-b pb-2 text-base font-semibold">
                Déroulé jour par jour
            </h3>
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
                                    {savedSpecials.length > 0 &&
                                        (session.type === 'session' ||
                                            session.type === 'workshop') && (
                                            <Field
                                                id={`${session._key}-special`}
                                                label="Session spéciale"
                                                optional
                                            >
                                                <select
                                                    id={`${session._key}-special`}
                                                    className={selectClassName}
                                                    value={
                                                        session.special_session_id ??
                                                        ''
                                                    }
                                                    onChange={(event) =>
                                                        linkSpecial(
                                                            index,
                                                            Number(
                                                                event.target
                                                                    .value,
                                                            ) || null,
                                                        )
                                                    }
                                                >
                                                    <option value="">
                                                        Aucune
                                                    </option>
                                                    {savedSpecials.map(
                                                        (special) => (
                                                            <option
                                                                key={special.id}
                                                                value={
                                                                    special.id ??
                                                                    ''
                                                                }
                                                            >
                                                                {special.title[
                                                                    editor
                                                                        .defaultLocale
                                                                ] ||
                                                                    'Sans titre'}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            </Field>
                                        )}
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
                                    {session.type !== 'break' && (
                                        <TranslatableField
                                            {...shared}
                                            id={`${session._key}-description`}
                                            label="Description"
                                            multiline
                                            value={session.description}
                                            onChange={(description) =>
                                                update(index, { description })
                                            }
                                            errorKey={`${path}.description`}
                                        />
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

const withKeys = <T extends { id: number | null }>(rows: T[]) =>
    rows.map((row) => ({ ...row, _key: `id-${row.id}` }));

export default function Programme({
    editor,
    specialSessions,
    sessions,
}: {
    editor: EditorSummary;
    specialSessions: Omit<SpecialRow, '_key'>[];
    sessions: Omit<Session, '_key'>[];
}) {
    return (
        <>
            <Head title={`Programme - ${editor.acronym}`} />
            <ProgrammeForm
                key={JSON.stringify([specialSessions, sessions])}
                editor={editor}
                initial={{
                    special_sessions: withKeys(specialSessions),
                    sessions: withKeys(sessions),
                }}
            />
        </>
    );
}
