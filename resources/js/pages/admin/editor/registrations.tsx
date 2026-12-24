import { Head, Link, router, useForm } from '@inertiajs/react';
import { Check, Download, FileText, X } from 'lucide-react';
import { useState } from 'react';
import RegistrationsController from '@/actions/App/Http/Controllers/Admin/Editor/RegistrationsController';
import SubmissionsController from '@/actions/App/Http/Controllers/Admin/Editor/SubmissionsController';
import { Field } from '@/components/admin/field';
import {
    categoryLabels,
    registrationLabels,
} from '@/components/admin/registration-labels';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { formatAdminDay } from '@/lib/admin';
import { formatMoney } from '@/lib/conference';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';
import type { FeeCategory } from '@/types/conference';
import type { RegistrationStatus } from '@/types/submissions';

type Registration = {
    id: number;
    number: number;
    name: string;
    email: string;
    affiliation: string | null;
    country: string | null;
    category: FeeCategory;
    attendance: 'in_person' | 'online';
    member: boolean;
    paper: { id: number; number: number; title: string } | null;
    currency: string;
    baseAmount: number;
    discountAmount: number;
    extraAmount: number;
    totalAmount: number;
    status: RegistrationStatus;
    message: string | null;
    createdAt: string | null;
    studentProofUrl: string | null;
    memberProofUrl: string | null;
    attended: boolean;
};

const statuses: (RegistrationStatus | null)[] = [
    null,
    'pending',
    'confirmed',
    'declined',
    'cancelled',
];

const tones: Record<RegistrationStatus, string> = {
    pending:
        'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
    confirmed:
        'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
    declined: 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
    cancelled: 'bg-muted text-muted-foreground',
};

function RegistrationRow({
    registration,
    editor,
}: {
    registration: Registration;
    editor: EditorSummary;
}) {
    const [declining, setDeclining] = useState(false);
    const form = useForm({ status: 'declined', message: '' });
    const ids = { conference: editor.id, registration: registration.id };
    const money = (value: number) =>
        formatMoney(value, registration.currency, 'fr');
    const breakdown = [
        registration.discountAmount > 0 &&
            `réduction ${money(registration.discountAmount)}`,
        registration.extraAmount > 0 &&
            `sur place +${money(registration.extraAmount)}`,
    ].filter(Boolean);
    const { paper } = registration;

    return (
        <li className="grid gap-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                        <span className="text-sm text-muted-foreground tabular-nums">
                            n° {registration.number}
                        </span>
                        {registration.name}
                        <span
                            className={cn(
                                'rounded-full px-2.5 py-0.5 text-xs font-medium',
                                tones[registration.status],
                            )}
                        >
                            {registrationLabels[registration.status]}
                        </span>
                    </p>
                    <p className="text-sm text-muted-foreground">
                        {[
                            registration.email,
                            registration.affiliation,
                            registration.country,
                        ]
                            .filter(Boolean)
                            .join(' · ')}
                    </p>
                    <p className="mt-1 text-sm">
                        {categoryLabels[registration.category]},{' '}
                        {registration.attendance === 'online'
                            ? 'en ligne'
                            : 'sur place'}
                        {registration.member && ', membre'}
                        {registration.createdAt &&
                            ` · inscrit le ${formatAdminDay(registration.createdAt.slice(0, 10))}`}
                    </p>
                    {paper && (
                        <Link
                            href={SubmissionsController.show.url({
                                conference: editor.id,
                                submission: paper.id,
                            })}
                            className="mt-1 block text-sm underline underline-offset-4"
                        >
                            Article n° {paper.number} : {paper.title}
                        </Link>
                    )}
                </div>
                <div className="sm:text-end">
                    <p className="text-lg font-semibold tabular-nums">
                        {money(registration.totalAmount)}
                    </p>
                    {breakdown.length > 0 && (
                        <p className="text-sm text-muted-foreground">
                            {money(registration.baseAmount)},{' '}
                            {breakdown.join(', ')}
                        </p>
                    )}
                </div>
            </div>
            {registration.message && (
                <p className="text-sm whitespace-pre-line text-muted-foreground">
                    {registration.message}
                </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
                {(
                    [
                        ['Carte d’étudiant', registration.studentProofUrl],
                        ['Carte de membre', registration.memberProofUrl],
                    ] as const
                ).map(
                    ([label, url]) =>
                        url && (
                            <Button
                                key={label}
                                variant="ghost"
                                size="sm"
                                asChild
                            >
                                <a href={url} target="_blank" rel="noreferrer">
                                    <FileText
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                    {label}
                                </a>
                            </Button>
                        ),
                )}
                {registration.status === 'pending' && (
                    <Button
                        size="sm"
                        onClick={() =>
                            router.put(
                                RegistrationsController.update.url(ids),
                                { status: 'confirmed' },
                                { preserveScroll: true },
                            )
                        }
                    >
                        <Check className="size-4" aria-hidden="true" />
                        Confirmer
                    </Button>
                )}
                {registration.status === 'confirmed' && (
                    <label className="flex h-8 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm">
                        <input
                            type="checkbox"
                            className="size-4 accent-primary"
                            checked={registration.attended}
                            onChange={() =>
                                router.post(
                                    RegistrationsController.attendance.url(ids),
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                        />
                        Présent
                    </label>
                )}
                {(registration.status === 'pending' ||
                    registration.status === 'confirmed') &&
                    !declining && (
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeclining(true)}
                        >
                            <X className="size-4" aria-hidden="true" />
                            {registration.status === 'pending'
                                ? 'Refuser'
                                : 'Revenir sur la confirmation'}
                        </Button>
                    )}
            </div>

            {declining && (
                <form
                    noValidate
                    className="grid gap-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.put(RegistrationsController.update.url(ids), {
                            preserveScroll: true,
                            onSuccess: () => setDeclining(false),
                        });
                    }}
                >
                    <Field
                        id={`message-${registration.id}`}
                        label="Raison du refus, envoyée au participant"
                        error={form.errors.message}
                    >
                        <Textarea
                            id={`message-${registration.id}`}
                            rows={2}
                            autoFocus
                            value={form.data.message}
                            onChange={(event) =>
                                form.setData('message', event.target.value)
                            }
                        />
                    </Field>
                    <div className="flex gap-2">
                        <Button
                            type="submit"
                            size="sm"
                            disabled={form.processing}
                        >
                            Refuser l’inscription
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setDeclining(false)}
                        >
                            Annuler
                        </Button>
                    </div>
                </form>
            )}
        </li>
    );
}

export default function Registrations({
    editor,
    registrations,
    counts,
    status,
    unregistered,
    open,
}: {
    editor: EditorSummary;
    registrations: Registration[];
    counts: Partial<Record<RegistrationStatus, number>>;
    status: RegistrationStatus | null;
    unregistered: {
        id: number;
        number: number;
        title: string;
        author: string;
    }[];
    open: boolean;
}) {
    const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);

    return (
        <>
            <Head title={`Inscriptions - ${editor.acronym}`} />
            <div className="grid grid-cols-1 gap-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-semibold">Inscriptions</h2>
                        <p className="mt-1 max-w-[65ch] text-muted-foreground">
                            {open
                                ? 'Les participants s’inscrivent depuis le site. '
                                : 'Les inscriptions sont fermées : ouvrez-les dans « Frais ». '}
                            Le montant est calculé automatiquement. Le paiement
                            se fait en dehors de la plateforme : confirmez
                            l’inscription quand vous l’avez reçu.
                        </p>
                    </div>
                    {total > 0 && (
                        <Button variant="outline" asChild>
                            <a
                                href={RegistrationsController.exportMethod.url(
                                    editor.id,
                                )}
                            >
                                <Download
                                    className="size-4"
                                    aria-hidden="true"
                                />
                                Exporter
                            </a>
                        </Button>
                    )}
                </div>

                {total > 0 && (
                    <nav aria-label="Filtrer par statut">
                        <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
                            {statuses.map((option) => (
                                <li key={option ?? 'all'} className="shrink-0">
                                    <Link
                                        href={RegistrationsController.index.url(
                                            editor.id,
                                            option
                                                ? { query: { status: option } }
                                                : undefined,
                                        )}
                                        preserveScroll
                                        aria-current={
                                            option === status
                                                ? 'page'
                                                : undefined
                                        }
                                        className={cn(
                                            'flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                                            option === status
                                                ? 'border-primary bg-primary text-primary-foreground'
                                                : 'hover:bg-muted',
                                        )}
                                    >
                                        {option
                                            ? registrationLabels[option]
                                            : 'Toutes'}
                                        <span className="tabular-nums opacity-70">
                                            {option
                                                ? (counts[option] ?? 0)
                                                : total}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                )}

                {registrations.length === 0 ? (
                    <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                        {total === 0
                            ? 'Aucune inscription pour l’instant.'
                            : 'Aucune inscription avec ce statut.'}
                    </p>
                ) : (
                    <ul className="divide-y rounded-lg border">
                        {registrations.map((registration) => (
                            <RegistrationRow
                                key={registration.id}
                                registration={registration}
                                editor={editor}
                            />
                        ))}
                    </ul>
                )}

                {unregistered.length > 0 && (
                    <section
                        aria-labelledby="unregistered"
                        className="grid gap-3"
                    >
                        <div>
                            <h3
                                id="unregistered"
                                className="text-lg font-semibold"
                            >
                                Articles acceptés sans inscription
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                Écrivez à leurs auteurs depuis la page « E-mails
                                ».
                            </p>
                        </div>
                        <ul className="divide-y rounded-lg border">
                            {unregistered.map((paper) => (
                                <li key={paper.id} className="p-4 text-sm">
                                    <Link
                                        href={SubmissionsController.show.url({
                                            conference: editor.id,
                                            submission: paper.id,
                                        })}
                                        className="font-medium underline-offset-4 hover:underline"
                                    >
                                        n° {paper.number} · {paper.title}
                                    </Link>
                                    <span className="block text-muted-foreground">
                                        {paper.author}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </>
    );
}
