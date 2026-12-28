import { useConference, useT } from '@/lib/conference';
import type { SpecialSession } from '@/types/conference';

/** What a special session is about and who runs it. */
export default function SpecialSessionDetails({
    session,
}: {
    session: SpecialSession;
}) {
    const t = useT();
    const { direction } = useConference();
    const chair = [session.chair, session.chairAffiliation]
        .filter(Boolean)
        .join(direction === 'rtl' ? '، ' : ', ');

    return (
        <>
            {session.description && (
                <p className="mt-1 max-w-[65ch] text-c-muted">
                    {session.description}
                </p>
            )}
            {(chair || session.contactEmail) && (
                <p className="mt-2 text-sm">
                    {chair && t('session.chair', { name: chair })}
                    {chair && session.contactEmail && ' · '}
                    {session.contactEmail && (
                        <a
                            href={`mailto:${session.contactEmail}`}
                            className="c-link c-focus rounded-sm"
                            dir="ltr"
                        >
                            {session.contactEmail}
                        </a>
                    )}
                </p>
            )}
        </>
    );
}
