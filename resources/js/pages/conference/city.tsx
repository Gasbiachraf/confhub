import { Head } from '@inertiajs/react';
import { MapPin } from 'lucide-react';
import PageHeading from '@/components/conference/page-heading';
import { useConference, useT } from '@/lib/conference';
import type { Monument } from '@/types/conference';

export default function City({
    cityDescription,
    monuments,
}: {
    cityDescription: string | null;
    monuments: Monument[];
}) {
    const conference = useConference();
    const t = useT();
    const title = conference.city ?? t('city.title');

    return (
        <>
            <Head title={`${title} - ${conference.acronym}`} />
            <PageHeading title={title} />

            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <section className="grid gap-8 border-b border-c-line py-10 lg:grid-cols-[2fr_1fr]">
                    {cityDescription && (
                        <div className="max-w-[65ch] space-y-4 text-lg leading-relaxed">
                            {cityDescription
                                .split(/\n{2,}/)
                                .map((paragraph) => (
                                    <p key={paragraph}>{paragraph}</p>
                                ))}
                        </div>
                    )}
                    {conference.venue && (
                        <div className="self-start rounded-xl border border-c-line bg-c-surface p-5">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-c-muted">
                                <MapPin className="size-4" aria-hidden="true" />
                                {t('city.venue')}
                            </h2>
                            <p className="mt-2 text-lg font-semibold">
                                {conference.venue}
                            </p>
                        </div>
                    )}
                </section>

                {monuments.length > 0 && (
                    <section
                        aria-labelledby="monuments"
                        className="grid gap-6 py-10 lg:grid-cols-[1fr_3fr]"
                    >
                        <h2
                            id="monuments"
                            className="font-display text-2xl font-bold"
                        >
                            {t('city.monuments')}
                        </h2>
                        <ul className="grid gap-x-10 sm:grid-cols-2">
                            {monuments.map((monument) => (
                                <li
                                    key={monument.id}
                                    className="border-t border-c-line py-5"
                                >
                                    {monument.image && (
                                        <img
                                            src={monument.image}
                                            alt=""
                                            loading="lazy"
                                            className="mb-4 aspect-[3/2] w-full rounded-lg object-cover"
                                        />
                                    )}
                                    <h3 className="text-xl font-semibold">
                                        {monument.name}
                                    </h3>
                                    {monument.description && (
                                        <p className="mt-2 text-c-muted">
                                            {monument.description}
                                        </p>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </>
    );
}
