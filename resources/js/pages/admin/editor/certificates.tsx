import { Head, router, useForm } from '@inertiajs/react';
import { Award, ExternalLink, Send } from 'lucide-react';
import CertificatesController from '@/actions/App/Http/Controllers/Admin/Editor/CertificatesController';
import DocumentsController from '@/actions/App/Http/Controllers/Admin/Editor/DocumentsController';
import DocumentUpload from '@/components/admin/document-upload';
import { TextField } from '@/components/admin/field';
import { Button } from '@/components/ui/button';
import { formatAdminDay } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';

type CertificateType = 'author' | 'reviewer' | 'participant';

type Certificate = {
    id: number;
    type: CertificateType;
    name: string;
    email: string;
    paper: string | null;
    url: string;
    sentAt: string | null;
    revoked: boolean;
};

const types: Record<CertificateType, { title: string; who: string }> = {
    author: {
        title: 'Auteurs',
        who: 'Les auteurs des articles acceptés.',
    },
    reviewer: {
        title: 'Évaluateurs',
        who: 'Les évaluateurs qui ont rendu au moins une évaluation.',
    },
    participant: {
        title: 'Participants',
        who: 'Les inscrits marqués « Présent » dans la page « Inscriptions ».',
    },
};

function SignatoryForm({
    editor,
    signatory,
}: {
    editor: EditorSummary;
    signatory: {
        signatory_name: string | null;
        signatory_role: string | null;
    };
}) {
    const form = useForm({
        signatory_name: signatory.signatory_name ?? '',
        signatory_role: signatory.signatory_role ?? '',
    });

    return (
        <form
            noValidate
            className="grid gap-4"
            onSubmit={(event) => {
                event.preventDefault();
                form.put(CertificatesController.update.url(editor.id), {
                    preserveScroll: true,
                });
            }}
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                    id="signatory_name"
                    label="Signataire"
                    optional
                    value={form.data.signatory_name}
                    error={form.errors.signatory_name}
                    onChange={(event) =>
                        form.setData('signatory_name', event.target.value)
                    }
                />
                <TextField
                    id="signatory_role"
                    label="Fonction"
                    optional
                    placeholder="Présidence du comité d’organisation"
                    value={form.data.signatory_role}
                    error={form.errors.signatory_role}
                    onChange={(event) =>
                        form.setData('signatory_role', event.target.value)
                    }
                />
            </div>
            <Button
                type="submit"
                variant="outline"
                className="w-full sm:w-fit"
                disabled={!form.isDirty || form.processing}
            >
                Enregistrer
            </Button>
        </form>
    );
}

export default function Certificates({
    editor,
    signatory,
    hasSignature,
    types: groups,
    certificates,
}: {
    editor: EditorSummary;
    signatory: {
        signatory_name: string | null;
        signatory_role: string | null;
    };
    hasSignature: boolean;
    types: { value: CertificateType; issued: number; missing: number }[];
    certificates: Certificate[];
}) {
    return (
        <>
            <Head title={`Attestations - ${editor.acronym}`} />
            <div className="grid gap-10">
                <section className="grid gap-5">
                    <div>
                        <h2 className="text-xl font-semibold">Attestations</h2>
                        <p className="mt-1 max-w-[65ch] text-muted-foreground">
                            Chaque attestation porte un code QR : en le
                            scannant, n’importe qui peut vérifier qu’elle est
                            authentique.
                        </p>
                    </div>
                    <SignatoryForm editor={editor} signatory={signatory} />
                    <DocumentUpload
                        label="Signature ou cachet"
                        hint="Image PNG à fond transparent de préférence, ou JPG."
                        accept=".png,.jpg,.jpeg"
                        name={hasSignature ? 'Signature actuelle' : null}
                        url={DocumentsController.store.url({
                            conference: editor.id,
                            document: 'signature',
                        })}
                    />
                </section>

                <section aria-labelledby="issue" className="grid gap-3">
                    <h3 id="issue" className="text-lg font-semibold">
                        Créer et envoyer
                    </h3>
                    <ul className="divide-y rounded-lg border">
                        {groups.map((group) => (
                            <li
                                key={group.value}
                                className="flex flex-wrap items-center gap-4 p-4"
                            >
                                <div className="min-w-60 flex-1">
                                    <p className="font-medium">
                                        {types[group.value].title}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {types[group.value].who}{' '}
                                        {group.issued > 0 &&
                                            `${group.issued} déjà créée${group.issued > 1 ? 's' : ''}.`}
                                    </p>
                                </div>
                                <Button
                                    disabled={group.missing === 0}
                                    variant={
                                        group.missing === 0
                                            ? 'outline'
                                            : 'default'
                                    }
                                    onClick={() => {
                                        if (
                                            window.confirm(
                                                `Créer et envoyer par e-mail ${group.missing} attestation${group.missing > 1 ? 's' : ''} ?`,
                                            )
                                        ) {
                                            router.post(
                                                CertificatesController.issue.url(
                                                    editor.id,
                                                ),
                                                { type: group.value },
                                                { preserveScroll: true },
                                            );
                                        }
                                    }}
                                >
                                    <Award
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {group.missing === 0
                                        ? 'Rien à envoyer'
                                        : `Envoyer ${group.missing} attestation${group.missing > 1 ? 's' : ''}`}
                                </Button>
                            </li>
                        ))}
                    </ul>
                </section>

                {certificates.length > 0 && (
                    <section aria-labelledby="issued" className="grid gap-3">
                        <h3 id="issued" className="text-lg font-semibold">
                            Déjà créées
                        </h3>
                        <ul className="divide-y rounded-lg border">
                            {certificates.map((certificate) => {
                                const ids = {
                                    conference: editor.id,
                                    certificate: certificate.id,
                                };

                                return (
                                    <li
                                        key={certificate.id}
                                        className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4"
                                    >
                                        <div className="min-w-60 flex-1 text-sm">
                                            <p
                                                className={cn(
                                                    'font-medium',
                                                    certificate.revoked &&
                                                        'text-muted-foreground line-through',
                                                )}
                                            >
                                                {certificate.name}
                                            </p>
                                            <p className="text-muted-foreground">
                                                {types[certificate.type].title}{' '}
                                                · {certificate.email}
                                                {certificate.sentAt &&
                                                    ` · envoyée le ${formatAdminDay(certificate.sentAt.slice(0, 10))}`}
                                                {certificate.revoked &&
                                                    ' · révoquée'}
                                            </p>
                                            {certificate.paper && (
                                                <p className="text-muted-foreground">
                                                    {certificate.paper}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                asChild
                                            >
                                                <a
                                                    href={certificate.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    <ExternalLink
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    Voir
                                                </a>
                                            </Button>
                                            {!certificate.revoked && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() =>
                                                        router.post(
                                                            CertificatesController.resend.url(
                                                                ids,
                                                            ),
                                                            {},
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    <Send
                                                        className="size-4"
                                                        aria-hidden="true"
                                                    />
                                                    Renvoyer
                                                </Button>
                                            )}
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() =>
                                                    router.post(
                                                        CertificatesController.toggle.url(
                                                            ids,
                                                        ),
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                {certificate.revoked
                                                    ? 'Rétablir'
                                                    : 'Révoquer'}
                                            </Button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}
            </div>
        </>
    );
}
