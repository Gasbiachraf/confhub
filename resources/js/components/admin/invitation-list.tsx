import { router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { formatAdminDay } from '@/lib/admin';

export type PendingInvitation = {
    id: number;
    email: string;
    name?: string | null;
    sentAt: string | null;
    declinedAt: string | null;
    declineReason: string | null;
};

/** Invitations without a yes: still waiting, or declined with a reason. */
export default function InvitationList({
    invitations,
    inviteUrl,
    revokeUrl,
}: {
    invitations: PendingInvitation[];
    inviteUrl: string;
    revokeUrl: (id: number) => string;
}) {
    if (invitations.length === 0) {
        return null;
    }

    return (
        <section aria-labelledby="pending" className="grid gap-3">
            <h3 id="pending" className="text-lg font-semibold">
                Invitations en attente
            </h3>
            <ul className="divide-y rounded-lg border">
                {invitations.map((invitation) => (
                    <li
                        key={invitation.id}
                        className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">
                                {invitation.name
                                    ? `${invitation.name} (${invitation.email})`
                                    : invitation.email}
                            </p>
                            {invitation.declinedAt ? (
                                <p className="text-sm text-rose-700 dark:text-rose-400">
                                    Déclinée le{' '}
                                    {formatAdminDay(
                                        invitation.declinedAt.slice(0, 10),
                                    )}
                                    {invitation.declineReason &&
                                        ` : « ${invitation.declineReason} »`}
                                </p>
                            ) : (
                                invitation.sentAt && (
                                    <p className="text-sm text-muted-foreground">
                                        Envoyée le{' '}
                                        {formatAdminDay(
                                            invitation.sentAt.slice(0, 10),
                                        )}
                                    </p>
                                )
                            )}
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                    router.post(
                                        inviteUrl,
                                        { email: invitation.email },
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                Renvoyer
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                    router.delete(revokeUrl(invitation.id), {
                                        preserveScroll: true,
                                    })
                                }
                            >
                                {invitation.declinedAt ? 'Effacer' : 'Annuler'}
                            </Button>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
