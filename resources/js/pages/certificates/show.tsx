import { Head, Link } from '@inertiajs/react';
import { BadgeCheck, Download, ShieldX } from 'lucide-react';
import PlatformLayout from '@/layouts/platform-layout';
import { formatDay, formatDayRange } from '@/lib/conference';

const roles = {
    author: 'a présenté l’article',
    reviewer: 'a évalué des articles pour le comité de lecture',
    participant: 'a participé à la conférence',
};

/** What a QR code opens: is this certificate genuine? */
export default function CertificateCheck({
    certificate,
    conference,
}: {
    certificate: {
        type: keyof typeof roles;
        name: string;
        paper: string | null;
        code: string;
        issuedAt: string | null;
        valid: boolean;
        pdfUrl: string | null;
    };
    conference: {
        acronym: string;
        name: string | null;
        establishment: string;
        startsOn: string;
        endsOn: string;
        path: string | null;
    };
}) {
    return (
        <PlatformLayout>
            <Head title={`Attestation ${certificate.code}`}>
                <meta name="robots" content="noindex" />
            </Head>
            <div className="mx-auto grid w-full max-w-2xl gap-8 px-4 py-14 sm:px-6">
                {certificate.valid ? (
                    <h1 className="flex items-start gap-3 font-display text-4xl font-bold tracking-tight">
                        <BadgeCheck
                            className="mt-1 size-9 shrink-0 text-c-accent-text"
                            aria-hidden="true"
                        />
                        Attestation authentique
                    </h1>
                ) : (
                    <h1 className="flex items-start gap-3 font-display text-4xl font-bold tracking-tight text-c-danger">
                        <ShieldX
                            className="mt-1 size-9 shrink-0"
                            aria-hidden="true"
                        />
                        Attestation révoquée
                    </h1>
                )}

                {!certificate.valid && (
                    <p className="text-lg">
                        Les organisateurs ont annulé cette attestation. Elle ne
                        doit plus être acceptée.
                    </p>
                )}

                <div className="rounded-xl border border-c-line bg-c-surface p-6">
                    <p className="font-display text-2xl font-bold">
                        {certificate.name}
                    </p>
                    <p className="mt-1 text-c-muted">
                        {roles[certificate.type]}
                    </p>
                    {certificate.paper && (
                        <p className="mt-2 text-lg font-semibold">
                            {certificate.paper}
                        </p>
                    )}
                    <dl className="mt-6 grid gap-3 border-t border-c-line pt-5 sm:grid-cols-[9rem_1fr]">
                        <dt className="text-c-muted">Conférence</dt>
                        <dd>
                            {conference.path ? (
                                <Link
                                    href={conference.path}
                                    className="c-link c-focus rounded-sm"
                                >
                                    {conference.acronym}
                                </Link>
                            ) : (
                                conference.acronym
                            )}
                            {conference.name && ` · ${conference.name}`}
                        </dd>
                        <dt className="text-c-muted">Dates</dt>
                        <dd>
                            {formatDayRange(
                                conference.startsOn,
                                conference.endsOn,
                                'fr',
                            )}
                        </dd>
                        <dt className="text-c-muted">Établissement</dt>
                        <dd>{conference.establishment}</dd>
                        {certificate.issuedAt && (
                            <>
                                <dt className="text-c-muted">Délivrée le</dt>
                                <dd>
                                    {formatDay(
                                        certificate.issuedAt.slice(0, 10),
                                        'fr',
                                    )}
                                </dd>
                            </>
                        )}
                        <dt className="text-c-muted">Code</dt>
                        <dd className="font-mono">{certificate.code}</dd>
                    </dl>
                </div>

                {certificate.pdfUrl && (
                    <a
                        href={certificate.pdfUrl}
                        className="c-button c-focus w-fit"
                    >
                        <Download className="size-4" aria-hidden="true" />
                        Ouvrir le PDF
                    </a>
                )}
            </div>
        </PlatformLayout>
    );
}
