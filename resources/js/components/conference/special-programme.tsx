import { CalendarDays, MapPin, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import SpecialSessionDetails from '@/components/conference/special-session-details';
import { formatDay, useConference, useT } from '@/lib/conference';
import type { ProgrammeDay, SpecialSession } from '@/types/conference';

type Slot = SpecialSession['slots'][number];

/** Links back to the day in the timetable above. */
function Slots({ slots }: { slots: Slot[] }) {
    const conference = useConference();

    return (
        <ul className="mt-3 grid gap-1.5 text-sm">
            {slots.map((slot) => (
                <li
                    key={slot.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1"
                >
                    <a
                        href={`#day-${slot.day}`}
                        className="c-focus c-link inline-flex items-center gap-1.5 rounded-sm font-medium"
                    >
                        <CalendarDays className="size-4" aria-hidden="true" />
                        {formatDay(slot.day, conference.locale, {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                        })}
                        <span dir="ltr" className="tabular-nums">
                            {slot.startsAt} – {slot.endsAt}
                        </span>
                    </a>
                    {slot.location && (
                        <span className="flex items-center gap-1.5 text-c-muted">
                            <MapPin className="size-4" aria-hidden="true" />
                            {slot.location}
                        </span>
                    )}
                </li>
            ))}
        </ul>
    );
}

function Entry({
    id,
    label,
    title,
    children,
}: {
    id: string;
    label: string;
    title: string;
    children: ReactNode;
}) {
    return (
        <li
            id={id}
            className="scroll-mt-32 border-t border-c-line py-5 first:border-0 first:pt-0"
        >
            <p className="mb-1 text-sm font-semibold text-c-accent-text">
                {label}
            </p>
            <h3 className="text-lg font-semibold">{title}</h3>
            {children}
        </li>
    );
}

/**
 * Special sessions, with their time once they have one, then the workshops
 * of the timetable that do not belong to a special session.
 */
export default function SpecialProgramme({
    specialSessions,
    days,
}: {
    specialSessions: SpecialSession[];
    days: ProgrammeDay[];
}) {
    const t = useT();
    const workshops = days.flatMap((day) =>
        day.sessions
            .filter(
                (session) =>
                    session.type === 'workshop' && !session.specialSessionId,
            )
            .map((session) => ({ ...session, day: day.date })),
    );

    if (specialSessions.length + workshops.length === 0) {
        return null;
    }

    return (
        <section
            id="special-sessions"
            aria-labelledby="special-sessions-title"
            className="grid scroll-mt-32 gap-6 border-t border-c-line py-10 lg:grid-cols-[1fr_3fr]"
        >
            <h2
                id="special-sessions-title"
                className="font-display text-2xl font-bold"
            >
                {t('programme.special')}
            </h2>
            <ul>
                {specialSessions.map((session) => (
                    <Entry
                        key={session.id}
                        id={`special-${session.id}`}
                        label={t('session.special')}
                        title={session.title}
                    >
                        <SpecialSessionDetails session={session} />
                        {session.slots.length > 0 ? (
                            <Slots slots={session.slots} />
                        ) : (
                            <p className="mt-3 text-sm text-c-muted">
                                {t('programme.unscheduled')}
                            </p>
                        )}
                    </Entry>
                ))}
                {workshops.map((workshop) => (
                    <Entry
                        key={`workshop-${workshop.id}`}
                        id={`workshop-${workshop.id}`}
                        label={t('session.workshop')}
                        title={workshop.title}
                    >
                        {workshop.description && (
                            <p className="mt-1 max-w-[65ch] text-c-muted">
                                {workshop.description}
                            </p>
                        )}
                        {workshop.speaker && (
                            <p className="mt-2 flex items-center gap-1.5 text-sm">
                                <UserRound
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                {workshop.speaker}
                            </p>
                        )}
                        <Slots slots={[workshop]} />
                    </Entry>
                ))}
            </ul>
        </section>
    );
}
