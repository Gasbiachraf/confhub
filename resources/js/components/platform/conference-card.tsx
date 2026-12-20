import { Link } from '@inertiajs/react';
import { CalendarDays, MapPin } from 'lucide-react';
import type { CSSProperties } from 'react';
import Zellige from '@/components/conference/zellige';
import { formatDayRange, readableOn } from '@/lib/conference';
import type { ConferenceSummary } from '@/types/conference';

/** "Call open" marker, shared by the landing page and the directory. */
export function OpenCallBadge() {
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
            <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-emerald-600"
            />
            Appel à communications ouvert
        </span>
    );
}

/**
 * One published conference, as a card linking to its site. Shows the
 * conference's own cover, or its accent colour with the zellige pattern
 * when it has none, so no stock photo stands in for a real event.
 */
export default function ConferenceCard({
    conference,
}: {
    conference: ConferenceSummary;
}) {
    const tint = {
        backgroundColor: conference.accentColor,
        color: readableOn(conference.accentColor),
    } as CSSProperties;

    return (
        <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-c-line bg-c-surface transition-shadow hover:shadow-lg">
            <div
                className="relative aspect-[16/9] overflow-hidden"
                style={tint}
            >
                {conference.coverImage ? (
                    <img
                        src={conference.coverImage}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                ) : (
                    <>
                        <Zellige className="absolute inset-0 size-full opacity-30" />
                        <span className="absolute inset-0 grid place-items-center font-display text-4xl font-bold tracking-tight">
                            {conference.acronym}
                        </span>
                    </>
                )}
            </div>
            <div className="flex flex-1 flex-col gap-3 p-5">
                {conference.submissionsOpen && (
                    <div>
                        <OpenCallBadge />
                    </div>
                )}
                <h3 className="font-display text-xl leading-snug font-bold">
                    <Link
                        href={conference.path}
                        className="c-focus rounded-sm after:absolute after:inset-0 after:content-['']"
                    >
                        {conference.acronym}
                        <span className="sr-only"> : </span>
                        <span className="mt-1 block text-base font-medium text-c-muted">
                            {conference.name}
                        </span>
                    </Link>
                </h3>
                <p className="text-sm text-c-muted">
                    {conference.establishment.name}
                </p>
                <ul className="mt-auto grid gap-1.5 border-t border-c-line pt-3 text-sm">
                    <li className="flex items-center gap-2">
                        <CalendarDays
                            className="size-4 shrink-0 text-c-accent-text"
                            aria-hidden="true"
                        />
                        {formatDayRange(
                            conference.startsOn,
                            conference.endsOn,
                            'fr',
                        )}
                    </li>
                    {conference.city && (
                        <li className="flex items-center gap-2">
                            <MapPin
                                className="size-4 shrink-0 text-c-accent-text"
                                aria-hidden="true"
                            />
                            {conference.city}
                        </li>
                    )}
                </ul>
            </div>
        </article>
    );
}
