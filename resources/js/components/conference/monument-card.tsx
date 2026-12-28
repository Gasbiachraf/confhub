import { MapPin } from 'lucide-react';
import Zellige from '@/components/conference/zellige';
import { useConference, useT } from '@/lib/conference';
import type { Monument } from '@/types/conference';

/** A place to visit, with a search on the map: no address to type in. */
export default function MonumentCard({
    monument,
    keepPhotoSpace = false,
}: {
    monument: Monument;
    /** Other cards of the row have a photo: fill the gap to keep them level. */
    keepPhotoSpace?: boolean;
}) {
    const { city } = useConference();
    const t = useT();
    const place = [monument.name, city].filter(Boolean).join(', ');

    return (
        <article className="flex h-full flex-col border-t border-c-line py-5">
            {monument.image ? (
                <img
                    src={monument.image}
                    alt=""
                    loading="lazy"
                    className="mb-4 aspect-[3/2] w-full rounded-lg object-cover"
                />
            ) : (
                keepPhotoSpace && (
                    <div className="mb-4 aspect-[3/2] w-full overflow-hidden rounded-lg bg-c-accent text-c-on-accent max-sm:hidden">
                        <Zellige className="size-full opacity-30" />
                    </div>
                )
            )}
            <h3 className="text-xl font-semibold">{monument.name}</h3>
            {monument.description && (
                <p className="mt-2 text-c-muted">{monument.description}</p>
            )}
            <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`${t('city.map')}: ${monument.name}`}
                className="c-focus c-link mt-3 inline-flex min-h-11 items-center gap-1.5 self-start rounded-sm font-medium"
            >
                <MapPin className="size-4" aria-hidden="true" />
                {t('city.map')}
            </a>
        </article>
    );
}
