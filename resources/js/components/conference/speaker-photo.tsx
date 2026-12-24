import { cn } from '@/lib/utils';
import type { Speaker } from '@/types/conference';

/** Portrait, or initials. The name always stands next to it. */
export default function SpeakerPhoto({
    speaker,
    className,
}: {
    speaker: Speaker;
    className?: string;
}) {
    const box = cn('shrink-0 rounded-full', className);

    return speaker.image ? (
        <img
            src={speaker.image}
            alt=""
            loading="lazy"
            className={cn(box, 'object-cover')}
        />
    ) : (
        <span
            aria-hidden="true"
            className={cn(
                box,
                'grid place-items-center bg-c-accent font-display text-xl font-bold text-c-on-accent',
            )}
        >
            {speaker.name
                .replace(/^(Pr|Prof|Dr)\.?\s+/i, '')
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join('')}
        </span>
    );
}
