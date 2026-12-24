import { Head, Link } from '@inertiajs/react';
import { Download } from 'lucide-react';
import KeyDates from '@/components/conference/key-dates';
import PageHeading from '@/components/conference/page-heading';
import { pageLimitText } from '@/components/conference/paper-form';
import { useConference, useT } from '@/lib/conference';
import type { KeyDate, PaperRules } from '@/types/conference';

export default function Guidelines({
    rules,
    keyDates,
}: {
    rules: PaperRules;
    keyDates: KeyDate[];
}) {
    const conference = useConference();
    const t = useT();
    const pages = pageLimitText(
        { min: rules.minPages, max: rules.maxPages },
        t,
    );

    return (
        <>
            <Head title={`${t('guidelines.title')} - ${conference.acronym}`} />
            <PageHeading title={t('guidelines.title')} />
            <div className="mx-auto grid max-w-6xl gap-12 px-4 py-10 sm:px-6">
                {(pages || rules.templateUrl) && (
                    <dl className="grid max-w-3xl gap-6 sm:grid-cols-2">
                        {pages && (
                            <div>
                                <dt className="text-c-muted">
                                    {t('guidelines.length')}
                                </dt>
                                <dd className="mt-1 font-display text-2xl font-bold">
                                    {pages}
                                </dd>
                            </div>
                        )}
                        {rules.templateUrl && (
                            <div>
                                <dt className="text-c-muted">
                                    {t('guidelines.template')}
                                </dt>
                                <dd className="mt-2">
                                    <a
                                        href={rules.templateUrl}
                                        className="c-button-quiet c-focus"
                                    >
                                        <Download
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        {t('guidelines.download')}
                                    </a>
                                </dd>
                            </div>
                        )}
                    </dl>
                )}
                {rules.guidelines && (
                    <p className="max-w-[65ch] text-lg leading-relaxed whitespace-pre-line">
                        {rules.guidelines}
                    </p>
                )}
                <section aria-labelledby="dates">
                    <h2
                        id="dates"
                        className="mb-8 font-display text-2xl font-bold"
                    >
                        {t('home.dates')}
                    </h2>
                    <KeyDates dates={keyDates} />
                </section>
                {conference.submissionsOpen && (
                    <Link
                        href={`${conference.path}/submit`}
                        className="c-button c-focus w-fit"
                    >
                        {t('nav.submit')}
                    </Link>
                )}
            </div>
        </>
    );
}
