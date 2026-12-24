import { daysUntil, formatDay, useConference, useT } from '@/lib/conference';
import type { MessageKey } from '@/lib/conference';
import { cn } from '@/lib/utils';
import type { KeyDate } from '@/types/conference';

export const dateLabels: Record<KeyDate['key'], MessageKey> = {
    abstract: 'date.abstract',
    submission: 'date.submission',
    notification: 'date.notification',
    finalVersion: 'date.finalVersion',
    event: 'date.event',
};

/** Index of the first milestone that has not passed, or -1. */
export function nextMilestone(dates: KeyDate[]): number {
    return dates.findIndex((item) => daysUntil(item.date) >= 0);
}

export function useRelativeDay() {
    const t = useT();

    return (day: string) => {
        const days = daysUntil(day);

        if (days < 0) {
            return t('date.past');
        }

        if (days === 0) {
            return t('date.today');
        }

        return days === 1 ? t('date.tomorrow') : t('date.inDays', { n: days });
    };
}

/**
 * The call-for-papers milestones as a timeline: a vertical rail on phones,
 * a horizontal one from the md breakpoint. The next milestone is marked.
 */
export default function KeyDates({ dates }: { dates: KeyDate[] }) {
    const { locale } = useConference();
    const t = useT();
    const relative = useRelativeDay();
    const next = nextMilestone(dates);

    return (
        <ol
            className={cn(
                'grid',
                dates.length > 4 ? 'md:grid-cols-5' : 'md:grid-cols-4',
            )}
        >
            {dates.map((item, index) => {
                const passed = daysUntil(item.date) < 0;
                const isNext = index === next;

                return (
                    <li
                        key={item.key}
                        className={cn(
                            'relative border-c-line ps-8 pb-8 last:pb-0 md:border-t-2 md:ps-0 md:pe-6 md:pt-6 md:pb-0',
                            'max-md:border-s-2 max-md:last:border-transparent',
                            isNext && 'md:border-c-mark',
                        )}
                    >
                        <span
                            aria-hidden="true"
                            className={cn(
                                'absolute size-3.5 rounded-full border-2 border-c-paper',
                                'max-md:-start-2 max-md:top-1 md:start-0 md:-top-2',
                                isNext
                                    ? 'bg-c-mark ring-4 ring-c-mark/30'
                                    : passed
                                      ? 'bg-c-line'
                                      : 'bg-c-accent-text',
                            )}
                        />
                        <p
                            className={cn(
                                'text-sm',
                                isNext
                                    ? 'font-semibold text-c-ink'
                                    : 'text-c-muted',
                            )}
                        >
                            {relative(item.date)}
                        </p>
                        <p
                            className={cn(
                                'mt-1 font-display text-xl font-bold',
                                passed && 'text-c-muted line-through',
                            )}
                        >
                            <time dateTime={item.date}>
                                {formatDay(item.date, locale)}
                            </time>
                        </p>
                        <p className="mt-1 text-c-muted">
                            {t(dateLabels[item.key])}
                        </p>
                    </li>
                );
            })}
        </ol>
    );
}
