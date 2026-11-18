import { Head, Link, useForm } from '@inertiajs/react';
import { Users } from 'lucide-react';
import InvitationController from '@/actions/App/Http/Controllers/InvitationController';
import { Button } from '@/components/ui/button';
import { dashboard } from '@/routes';

export default function Invitation({
    token,
    invitation,
    conference,
}: {
    token: string;
    invitation: { email: string; accepted: boolean; matches: boolean };
    conference: {
        acronym: string;
        name: string | null;
        establishment: string;
        startsOn: string;
        endsOn: string;
    };
}) {
    const form = useForm({});
    const dates = new Intl.DateTimeFormat('fr', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).formatRange(
        new Date(`${conference.startsOn}T00:00:00Z`),
        new Date(`${conference.endsOn}T00:00:00Z`),
    );

    return (
        <>
            <Head title={`Invitation - ${conference.acronym}`} />
            <section className="mx-auto grid w-full max-w-xl gap-6 px-4 py-10">
                <span className="grid size-12 place-items-center rounded-full bg-muted">
                    <Users className="size-6" aria-hidden="true" />
                </span>
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Comité de lecture de {conference.acronym}
                    </h1>
                    <p className="mt-2 text-muted-foreground">
                        {conference.establishment} vous invite à évaluer des
                        articles pour{' '}
                        {`${conference.name ?? conference.acronym} (${dates}).`}
                    </p>
                </div>

                {invitation.accepted ? (
                    <p className="rounded-lg bg-muted p-4">
                        Cette invitation a déjà été acceptée.
                    </p>
                ) : invitation.matches ? (
                    <>
                        <p className="text-sm text-muted-foreground">
                            Les articles vous seront confiés par le comité. Vous
                            recevrez un e-mail à chaque nouvel article, et
                            pourrez les évaluer depuis « Mes évaluations ».
                        </p>
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <Button
                                disabled={form.processing}
                                onClick={() =>
                                    form.post(
                                        InvitationController.accept.url(token),
                                    )
                                }
                            >
                                Rejoindre le comité
                            </Button>
                            <Button variant="ghost" asChild>
                                <Link href={dashboard()}>Plus tard</Link>
                            </Button>
                        </div>
                    </>
                ) : (
                    <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
                        Cette invitation a été envoyée à{' '}
                        <strong>{invitation.email}</strong>. Déconnectez-vous,
                        puis connectez-vous ou créez un compte avec cette
                        adresse pour l’accepter.
                    </p>
                )}
            </section>
        </>
    );
}
