import { Head, router, useForm } from '@inertiajs/react';
import { Mail, UserMinus } from 'lucide-react';
import ReviewersController from '@/actions/App/Http/Controllers/Admin/Editor/ReviewersController';
import { TextField } from '@/components/admin/field';
import { Button } from '@/components/ui/button';
import { formatAdminDay } from '@/lib/admin';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';
import type { ReviewMode } from '@/types/submissions';

type Reviewer = {
    id: number;
    name: string;
    email: string;
    assigned: number;
    done: number;
    late: number;
};

type Invitation = { id: number; email: string; sentAt: string | null };

const modes: { value: ReviewMode; label: string; detail: string }[] = [
    {
        value: 'single_blind',
        label: 'Simple aveugle',
        detail: 'Les évaluateurs voient les noms des auteurs ; les auteurs ne savent pas qui les évalue.',
    },
    {
        value: 'double_blind',
        label: 'Double aveugle',
        detail: 'Personne ne voit l’autre. Demandez aux auteurs un PDF sans leurs noms.',
    },
];

function InviteForm({ editor }: { editor: EditorSummary }) {
    const form = useForm({ email: '' });

    return (
        <form
            noValidate
            className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start"
            onSubmit={(event) => {
                event.preventDefault();
                form.post(ReviewersController.invite.url(editor.id), {
                    preserveScroll: true,
                    onSuccess: () => form.reset(),
                });
            }}
        >
            <TextField
                id="invite-email"
                label="Adresse e-mail"
                type="email"
                autoComplete="off"
                placeholder="prenom.nom@universite.ma"
                value={form.data.email}
                error={form.errors.email}
                onChange={(event) => form.setData('email', event.target.value)}
            />
            <Button
                type="submit"
                className="sm:mt-[1.375rem]"
                disabled={form.processing}
            >
                <Mail className="size-4" aria-hidden="true" />
                Inviter
            </Button>
        </form>
    );
}

function ModeForm({
    editor,
    mode,
}: {
    editor: EditorSummary;
    mode: ReviewMode;
}) {
    const form = useForm({ review_mode: mode });

    return (
        <form
            className="grid gap-3"
            onSubmit={(event) => {
                event.preventDefault();
                form.put(ReviewersController.updateMode.url(editor.id), {
                    preserveScroll: true,
                });
            }}
        >
            <fieldset className="grid gap-2">
                <legend className="sr-only">Mode d’évaluation</legend>
                {modes.map((option) => (
                    <label
                        key={option.value}
                        className={cn(
                            'flex cursor-pointer gap-3 rounded-lg border p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                            form.data.review_mode === option.value
                                ? 'border-primary bg-muted/60'
                                : 'hover:bg-muted/40',
                        )}
                    >
                        <input
                            type="radio"
                            name="review_mode"
                            className="mt-1 accent-primary"
                            checked={form.data.review_mode === option.value}
                            onChange={() =>
                                form.setData('review_mode', option.value)
                            }
                        />
                        <span>
                            <span className="block font-medium">
                                {option.label}
                            </span>
                            <span className="text-sm text-muted-foreground">
                                {option.detail}
                            </span>
                        </span>
                    </label>
                ))}
            </fieldset>
            {form.isDirty && (
                <Button
                    type="submit"
                    className="w-fit"
                    disabled={form.processing}
                >
                    Enregistrer le mode
                </Button>
            )}
        </form>
    );
}

export default function Reviewers({
    editor,
    reviewers,
    invitations,
    reviewMode,
}: {
    editor: EditorSummary;
    reviewers: Reviewer[];
    invitations: Invitation[];
    reviewMode: ReviewMode;
}) {
    return (
        <>
            <Head title={`Comité de lecture - ${editor.acronym}`} />
            <div className="grid gap-10">
                <div className="grid gap-4">
                    <div>
                        <h2 className="text-xl font-semibold">
                            Comité de lecture
                        </h2>
                        <p className="mt-1 text-muted-foreground">
                            Les personnes à qui vous pouvez confier des
                            articles. Elles reçoivent une invitation par e-mail
                            et l’acceptent avec leur compte.
                        </p>
                    </div>
                    <InviteForm editor={editor} />
                </div>

                <section aria-labelledby="members" className="grid gap-3">
                    <h3 id="members" className="text-lg font-semibold">
                        Membres{' '}
                        <span className="font-normal text-muted-foreground">
                            ({reviewers.length})
                        </span>
                    </h3>
                    {reviewers.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                            Personne pour l’instant. Invitez vos évaluateurs
                            avec leur adresse e-mail.
                        </p>
                    ) : (
                        <ul className="divide-y rounded-lg border">
                            {reviewers.map((reviewer) => (
                                <li
                                    key={reviewer.id}
                                    className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium">
                                            {reviewer.name}
                                        </p>
                                        <p className="truncate text-sm text-muted-foreground">
                                            {reviewer.email}
                                        </p>
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        {reviewer.done}/{reviewer.assigned}{' '}
                                        évaluation
                                        {reviewer.assigned > 1 ? 's' : ''}{' '}
                                        rendue
                                        {reviewer.done > 1 ? 's' : ''}
                                        {reviewer.late > 0 && (
                                            <span className="ms-2 font-medium text-rose-700 dark:text-rose-400">
                                                {reviewer.late} en retard
                                            </span>
                                        )}
                                    </p>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Retirer ${reviewer.name} du comité`}
                                        onClick={() => {
                                            if (
                                                window.confirm(
                                                    `Retirer ${reviewer.name} du comité de lecture ?`,
                                                )
                                            ) {
                                                router.delete(
                                                    ReviewersController.remove.url(
                                                        {
                                                            conference:
                                                                editor.id,
                                                            reviewer:
                                                                reviewer.id,
                                                        },
                                                    ),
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

                {invitations.length > 0 && (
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
                                            {invitation.email}
                                        </p>
                                        {invitation.sentAt && (
                                            <p className="text-sm text-muted-foreground">
                                                Envoyée le{' '}
                                                {formatAdminDay(
                                                    invitation.sentAt.slice(
                                                        0,
                                                        10,
                                                    ),
                                                )}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                router.post(
                                                    ReviewersController.invite.url(
                                                        editor.id,
                                                    ),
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
                                                router.delete(
                                                    ReviewersController.revoke.url(
                                                        {
                                                            conference:
                                                                editor.id,
                                                            invitation:
                                                                invitation.id,
                                                        },
                                                    ),
                                                    { preserveScroll: true },
                                                )
                                            }
                                        >
                                            Annuler
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <section
                    aria-labelledby="mode"
                    className="grid gap-3 border-t pt-8"
                >
                    <div>
                        <h3 id="mode" className="text-lg font-semibold">
                            Mode d’évaluation
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Les auteurs ne voient jamais le nom de leurs
                            évaluateurs.
                        </p>
                    </div>
                    <ModeForm
                        key={reviewMode}
                        editor={editor}
                        mode={reviewMode}
                    />
                </section>
            </div>
        </>
    );
}
