import { Head, Link } from '@inertiajs/react';
import PageHeading from '@/components/conference/page-heading';
import { formatDay, formatMoney, useConference, useT } from '@/lib/conference';
import { cn } from '@/lib/utils';
import type { Fee, FeeRules, KeyDate } from '@/types/conference';

/** One price, with the same price in the second currency under it. */
function Price({
    amounts,
    label,
    over,
}: {
    amounts: [number | null, string | null][];
    label?: string;
    /** This price no longer applies. */
    over?: boolean;
}) {
    const { locale } = useConference();
    const [main, ...others] = amounts
        .filter((pair): pair is [number, string] => {
            return pair[0] !== null && pair[1] !== null;
        })
        .map(([amount, currency]) => formatMoney(amount, currency, locale));

    return (
        <div className={cn('sm:text-end', over && 'text-c-muted')}>
            {label && <p className="text-sm text-c-muted">{label}</p>}
            <p
                className={cn(
                    'font-display text-3xl font-bold',
                    over && 'text-2xl line-through',
                )}
            >
                {main}
            </p>
            {others.map((other) => (
                <p key={other} className={cn(over && 'line-through')}>
                    {other}
                </p>
            ))}
        </div>
    );
}

export default function Fees({
    fees,
    rules,
    keyDates,
}: {
    fees: Fee[];
    rules: FeeRules;
    keyDates: KeyDate[];
}) {
    const conference = useConference();
    const t = useT();
    const finalVersion = keyDates.find((item) => item.key === 'finalVersion');
    const early = rules.earlyUntil && {
        date: formatDay(rules.earlyUntil, conference.locale),
    };
    const extras = [
        [rules.inPersonExtra, rules.currency] as const,
        [rules.secondInPersonExtra, rules.secondCurrency] as const,
    ]
        .filter(([amount]) => amount)
        .map(([amount, currency]) =>
            formatMoney(amount ?? 0, currency ?? '', conference.locale),
        );

    return (
        <>
            <Head title={`${t('fees.title')} - ${conference.acronym}`} />
            <PageHeading title={t('fees.title')}>{t('fees.intro')}</PageHeading>

            <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6">
                {fees.length === 0 ? (
                    <p className="text-lg text-c-muted">{t('fees.empty')}</p>
                ) : (
                    <ul className="max-w-4xl">
                        {fees.map((fee) => {
                            const hasLate =
                                fee.lateAmount !== null ||
                                fee.secondLateAmount !== null;

                            return (
                                <li
                                    key={fee.id}
                                    className="grid items-center gap-x-10 gap-y-3 border-b border-c-line py-6 first:pt-0 sm:grid-cols-[1fr_auto_auto]"
                                >
                                    <div>
                                        <h2 className="text-xl font-semibold">
                                            {t(`fee.${fee.category}`)}
                                        </h2>
                                        {fee.description && (
                                            <p className="mt-1 max-w-[50ch] text-c-muted">
                                                {fee.description}
                                            </p>
                                        )}
                                    </div>
                                    <Price
                                        label={
                                            early && hasLate
                                                ? t('fees.until', early)
                                                : undefined
                                        }
                                        over={rules.late && hasLate}
                                        amounts={[
                                            [fee.amount, rules.currency],
                                            [
                                                fee.secondAmount,
                                                rules.secondCurrency,
                                            ],
                                        ]}
                                    />
                                    {early && hasLate && (
                                        <Price
                                            label={t('fees.after', early)}
                                            amounts={[
                                                [
                                                    fee.lateAmount ??
                                                        fee.amount,
                                                    rules.currency,
                                                ],
                                                [
                                                    fee.secondLateAmount ??
                                                        fee.secondAmount,
                                                    rules.secondCurrency,
                                                ],
                                            ]}
                                        />
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}

                {fees.length > 0 && (
                    <ul className="grid max-w-4xl gap-2 rounded-xl border border-c-line bg-c-surface p-5">
                        {rules.memberOrganisation && rules.memberDiscount && (
                            <li>
                                {t('fees.member', {
                                    percent: rules.memberDiscount,
                                    organisation: rules.memberOrganisation,
                                })}
                            </li>
                        )}
                        {extras.length > 0 && (
                            <li>
                                {t('fees.extra', {
                                    amount: extras.join(' / '),
                                })}
                            </li>
                        )}
                        {finalVersion && (
                            <li>
                                {t('date.finalVersion')}:{' '}
                                <time
                                    dateTime={finalVersion.date}
                                    className="font-semibold"
                                >
                                    {formatDay(
                                        finalVersion.date,
                                        conference.locale,
                                    )}
                                </time>
                            </li>
                        )}
                    </ul>
                )}

                {conference.registrationOpen && (
                    <Link
                        href={`${conference.path}/register`}
                        className="c-button c-focus w-fit"
                    >
                        {t('nav.register')}
                    </Link>
                )}
            </div>
        </>
    );
}
