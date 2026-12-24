import { Head } from '@inertiajs/react';
import PageHeading from '@/components/conference/page-heading';
import SpeakerPhoto from '@/components/conference/speaker-photo';
import { useConference, useT } from '@/lib/conference';
import type { Speaker } from '@/types/conference';

export default function Speakers({ speakers }: { speakers: Speaker[] }) {
    const conference = useConference();
    const t = useT();

    return (
        <>
            <Head title={`${t('home.speakers')} - ${conference.acronym}`} />
            <PageHeading title={t('home.speakers')} />
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                {speakers.length === 0 ? (
                    <p className="text-lg text-c-muted">
                        {t('speakers.empty')}
                    </p>
                ) : (
                    <ul>
                        {speakers.map((speaker) => (
                            <li
                                key={speaker.id}
                                className="grid gap-5 border-b border-c-line py-8 first:pt-0 last:border-0 sm:grid-cols-[8rem_1fr] sm:gap-8"
                            >
                                <SpeakerPhoto
                                    speaker={speaker}
                                    className="size-28 text-3xl sm:size-32"
                                />
                                <div>
                                    <h2 className="font-display text-2xl font-bold">
                                        {speaker.name}
                                    </h2>
                                    <p className="text-c-muted">
                                        {[speaker.affiliation, speaker.country]
                                            .filter(Boolean)
                                            .join(', ')}
                                    </p>
                                    {speaker.talkTitle && (
                                        <p className="mt-3 text-lg font-semibold">
                                            {speaker.talkTitle}
                                        </p>
                                    )}
                                    {speaker.bio && (
                                        <p className="mt-2 max-w-[65ch] whitespace-pre-line">
                                            {speaker.bio}
                                        </p>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}
