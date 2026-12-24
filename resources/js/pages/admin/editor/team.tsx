import { Head, router } from '@inertiajs/react';
import { UserMinus } from 'lucide-react';
import TeamController from '@/actions/App/Http/Controllers/Admin/Editor/TeamController';
import InvitationList from '@/components/admin/invitation-list';
import type { PendingInvitation } from '@/components/admin/invitation-list';
import InviteForm from '@/components/admin/invite-form';
import { Button } from '@/components/ui/button';
import type { EditorSummary } from '@/types/admin';

type Person = { id: number; name: string; email: string };

export default function Team({
    editor,
    members,
    organisers,
    invitations,
}: {
    editor: EditorSummary;
    members: Person[];
    organisers: Person[];
    invitations: PendingInvitation[];
}) {
    return (
        <>
            <Head title={`Équipe - ${editor.acronym}`} />
            <div className="grid gap-10">
                <div className="grid gap-4">
                    <div>
                        <h2 className="text-xl font-semibold">Équipe</h2>
                        <p className="mt-1 text-muted-foreground">
                            Invitez des collègues à organiser {editor.acronym}{' '}
                            avec vous. Ils font tout comme vous, sauf choisir
                            l’équipe, et n’ont pas accès à vos autres
                            conférences.
                        </p>
                    </div>
                    <InviteForm url={TeamController.invite.url(editor.id)} />
                </div>

                <section aria-labelledby="organisers" className="grid gap-3">
                    <h3 id="organisers" className="text-lg font-semibold">
                        Co-organisateurs{' '}
                        <span className="font-normal text-muted-foreground">
                            ({organisers.length})
                        </span>
                    </h3>
                    {organisers.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                            Personne pour l’instant.
                        </p>
                    ) : (
                        <ul className="divide-y rounded-lg border">
                            {organisers.map((person) => (
                                <li
                                    key={person.id}
                                    className="flex items-center gap-4 p-4"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium">
                                            {person.name}
                                        </p>
                                        <p className="truncate text-sm text-muted-foreground">
                                            {person.email}
                                        </p>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Retirer ${person.name} de l’équipe`}
                                        onClick={() => {
                                            if (
                                                window.confirm(
                                                    `Retirer l’accès de ${person.name} à ${editor.acronym} ?`,
                                                )
                                            ) {
                                                router.delete(
                                                    TeamController.remove.url({
                                                        conference: editor.id,
                                                        organiser: person.id,
                                                    }),
                                                    { preserveScroll: true },
                                                );
                                            }
                                        }}
                                    >
                                        <UserMinus
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <InvitationList
                    invitations={invitations}
                    inviteUrl={TeamController.invite.url(editor.id)}
                    revokeUrl={(invitation) =>
                        TeamController.revoke.url({
                            conference: editor.id,
                            invitation,
                        })
                    }
                />

                <section
                    aria-labelledby="members"
                    className="grid gap-3 border-t pt-8"
                >
                    <div>
                        <h3 id="members" className="text-lg font-semibold">
                            {editor.establishment}
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Les membres de l’établissement ont accès à toutes
                            ses conférences.
                        </p>
                    </div>
                    <ul className="grid gap-1 text-sm">
                        {members.map((person) => (
                            <li key={person.id}>
                                {person.name}{' '}
                                <span className="text-muted-foreground">
                                    · {person.email}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </>
    );
}
