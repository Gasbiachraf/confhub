import { useConference, useT } from '@/lib/conference';
import type { Partner } from '@/types/conference';

const kinds = ['organiser', 'collaborator', 'technical', 'sponsor'] as const;

/** Logos sit on white: most are drawn for it, in dark mode too. */
function PartnerLogo({
    partner,
    compact = false,
}: {
    partner: Partner;
    compact?: boolean;
}) {
    const content = partner.image ? (
        <img
            src={partner.image}
            alt={partner.name}
            loading="lazy"
            className={
                compact
                    ? 'max-h-9 max-w-28 object-contain'
                    : 'max-h-14 max-w-36 object-contain'
            }
        />
    ) : (
        <span className="text-center font-semibold text-[#13222B]">
            {partner.name}
        </span>
    );
    const box = compact
        ? 'flex min-h-14 items-center justify-center rounded-lg border border-c-line bg-white px-4 py-2 text-sm'
        : 'flex min-h-20 min-w-36 items-center justify-center rounded-lg border border-c-line bg-white px-5 py-3';

    return partner.website ? (
        <a
            href={partner.website}
            target="_blank"
            rel="noreferrer"
            className={`c-focus ${box} hover:border-c-accent-text`}
        >
            {content}
        </a>
    ) : (
        <div className={box}>{content}</div>
    );
}

/** The home page's section: every partner, grouped by role. */
export function PartnersSection() {
    const { partners } = useConference();
    const t = useT();

    if (partners.length === 0) {
        return null;
    }

    return (
        <section
            id="partners"
            aria-labelledby="partners-title"
            className="grid gap-8 border-t border-c-line py-12 sm:py-16"
        >
            <h2
                id="partners-title"
                className="font-display text-2xl font-bold sm:text-3xl"
            >
                {t('home.partners')}
            </h2>
            <div className="flex flex-wrap gap-x-10 gap-y-8">
                {kinds
                    .map((kind) => ({
                        kind,
                        list: partners.filter(
                            (partner) => partner.kind === kind,
                        ),
                    }))
                    .filter(({ list }) => list.length > 0)
                    .map(({ kind, list }) => (
                        <div key={kind} className="grid content-start gap-3">
                            <h3 className="text-c-muted">
                                {t(`partner.${kind}`)}
                            </h3>
                            <ul className="flex flex-wrap gap-3">
                                {list.map((partner) => (
                                    <li key={partner.id}>
                                        <PartnerLogo partner={partner} />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
            </div>
        </section>
    );
}

/** A quiet row of logos at the foot of the other pages. */
export function PartnersStrip() {
    const { partners } = useConference();
    const t = useT();

    if (partners.length === 0) {
        return null;
    }

    return (
        <section
            aria-labelledby="partners-strip"
            className="mx-auto mt-16 w-full max-w-6xl px-4 sm:px-6"
        >
            <h2 id="partners-strip" className="text-sm text-c-muted">
                {t('home.partners')}
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
                {partners.map((partner) => (
                    <li key={partner.id}>
                        <PartnerLogo partner={partner} compact />
                    </li>
                ))}
            </ul>
        </section>
    );
}
