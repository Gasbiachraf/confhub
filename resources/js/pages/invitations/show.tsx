import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import InvitationController from '@/actions/App/Http/Controllers/InvitationController';
import { CField } from '@/components/conference/form';
import PlatformLayout from '@/layouts/platform-layout';
import { formatDayRange } from '@/lib/conference';
import { login, register } from '@/routes';

const roles = {
    reviewer: {
        title: 'Comité de lecture de',
        intro: 'vous invite à évaluer des articles pour',
        detail: 'Le comité vous confiera les articles un par un. Vous recevrez un e-mail à chaque fois, et pourrez refuser un article si vous n’êtes pas disponible.',
        accept: 'Rejoindre le comité',
    },
    organiser: {
        title: 'Organisation de',
        intro: 'vous invite à co-organiser',
        detail: 'Vous pourrez modifier le site, suivre les soumissions, les évaluations et les inscriptions de cette conférence.',
        accept: 'Rejoindre l’organisation',
    },
};

/** Opens without an account, so that saying no takes one click. */
export default function Invitation({
    token,
    invitation,
    signedIn,
    conference,
}: {
    token: string;
    invitation: {
        role: 'reviewer' | 'organiser';
        email: string;
        accepted: boolean;
        declined: boolean;
        matches: boolean;
    };
    signedIn: boolean;
    conference: {
        acronym: string;
        name: string | null;
        establishment: string;
        startsOn: string;
        endsOn: string;
    };
}) {
    const role = roles[invitation.role];
    const form = useForm({ reason: '' });
    const [declining, setDeclining] = useState(false);
    const dates = formatDayRange(conference.startsOn, conference.endsOn, 'fr');

    const answer = invitation.matches ? (
        <button
            type="button"
            className="c-button c-focus"
            disabled={form.processing}
            onClick={() => form.post(InvitationController.accept.url(token))}
        >
            {role.accept}
        </button>
    ) : signedIn ? null : (
        <>
            <Link href={login()} className="c-button c-focus">
                Se connecter pour accepter
            </Link>
            <Link href={register()} className="c-button-quiet c-focus">
                Créer un compte
            </Link>
        </>
    );

    return (
        <PlatformLayout>
            <Head title={`Invitation - ${conference.acronym}`} />
            <div className="mx-auto grid w-full max-w-2xl content-start gap-6 px-4 py-14 sm:px-6">
                <div>
                    <h1 className="font-display text-4xl font-bold tracking-tight">
                        {role.title} {conference.acronym}
                    </h1>
                    <p className="mt-4 text-lg text-c-muted">
                        {conference.establishment} {role.intro}{' '}
                        {`${conference.name ?? conference.acronym} (${dates}).`}
                    </p>
                </div>

                {invitation.accepted ? (
                    <p className="rounded-xl border border-c-line bg-c-surface p-4">
                        Cette invitation a déjà été acceptée.
                    </p>
                ) : (
                    <>
                        {invitation.declined ? (
                            <p className="rounded-xl border border-c-line bg-c-surface p-4">
                                Votre refus est enregistré et le comité est
                                prévenu. Vous pouvez encore changer d’avis.
                            </p>
                        ) : (
                            <p>{role.detail}</p>
                        )}

                        {signedIn && !invitation.matches && (
                            <p className="rounded-xl border-2 border-c-mark bg-c-surface p-4">
                                Cette invitation a été envoyée à{' '}
                                <strong>{invitation.email}</strong>.
                                Déconnectez-vous, puis utilisez un compte avec
                                cette adresse pour l’accepter.
                            </p>
                        )}
                        {!signedIn && (
                            <p className="text-c-muted">
                                Utilisez un compte avec l’adresse{' '}
                                <strong className="text-c-ink">
                                    {invitation.email}
                                </strong>
                                .
                            </p>
                        )}

                        <div className="flex flex-wrap gap-3">
                            {answer}
                            {!invitation.declined && !declining && (
                                <button
                                    type="button"
                                    className="c-button-quiet c-focus"
                                    onClick={() => setDeclining(true)}
                                >
                                    Décliner
                                </button>
                            )}
                        </div>

                        {declining && !invitation.declined && (
                            <form
                                noValidate
                                className="grid gap-4 rounded-xl border border-c-line bg-c-surface p-5"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    form.post(
                                        InvitationController.decline.url(token),
                                        { preserveScroll: true },
                                    );
                                }}
                            >
                                <CField
                                    id="reason"
                                    label="Un mot pour le comité"
                                    optionalLabel="(facultatif)"
                                    error={form.errors.reason}
                                >
                                    <textarea
                                        id="reason"
                                        rows={3}
                                        maxLength={500}
                                        className="c-input"
                                        value={form.data.reason}
                                        onChange={(event) =>
                                            form.setData(
                                                'reason',
                                                event.target.value,
                                            )
                                        }
                                    />
                                </CField>
                                <button
                                    type="submit"
                                    className="c-button c-focus w-full sm:w-fit"
                                    disabled={form.processing}
                                >
                                    Décliner l’invitation
                                </button>
                            </form>
                        )}
                    </>
                )}
            </div>
        </PlatformLayout>
    );
}
