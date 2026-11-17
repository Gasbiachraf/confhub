import { Head } from '@inertiajs/react';
import PageHeading from '@/components/conference/page-heading';
import { formatDay, formatMoney, useConference, useT } from '@/lib/conference';
import type { Fee, KeyDate } from '@/types/conference';

export default function Fees({
    fees,
    keyDates,
}: {
    fees: Fee[];
    keyDates: KeyDate[];
}) {
    const conference = useConference();
    const t = useT();
    const finalVersion = keyDates.find((item) => item.key === 'finalVersion');

    return (
        <>
            <Head title={`${t('fees.title')} - ${conference.acronym}`} />
            <PageHeading title={t('fees.title')}>{t('fees.intro')}</PageHeading>

            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
                {fees.length === 0 ? (
                    <p className="text-lg text-c-muted">{t('fees.empty')}</p>
                ) : (
                    <ul className="max-w-3xl">
                        {fees.map((fee) => (
                            <li
                                key={fee.id}
                                className="grid gap-x-8 gap-y-1 border-b border-c-line py-6 first:pt-0 sm:grid-cols-[1fr_auto]"
                            >
                                <h2 className="text-xl font-semibold">
                                    {t(`fee.${fee.category}`)}
                                </h2>
                                <p className="font-display text-3xl font-bold sm:row-span-2 sm:self-center sm:text-end">
                                    {formatMoney(
                                        fee.amount,
                                        conference.currency,
                                        conference.locale,
                                    )}
                                </p>
                                {fee.description && (
                                    <p className="max-w-[50ch] text-c-muted">
                                        {fee.description}
                                    </p>
                                )}
                            </li>
                        ))}
                    </ul>
                )}

                {finalVersion && fees.length > 0 && (
                    <p className="mt-8 max-w-3xl rounded-xl border border-c-line bg-c-surface p-5">
                        {t('date.finalVersion')}:{' '}
                        <time
                            dateTime={finalVersion.date}
                            className="font-semibold"
                        >
                            {formatDay(finalVersion.date, conference.locale)}
                        </time>
                    </p>
                )}
            </div>
        </>
    );
}
