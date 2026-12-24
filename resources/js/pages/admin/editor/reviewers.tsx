import { Head, router, useForm } from '@inertiajs/react';
import { UserMinus } from 'lucide-react';
import ReviewersController from '@/actions/App/Http/Controllers/Admin/Editor/ReviewersController';
import { Field } from '@/components/admin/field';
import InvitationList from '@/components/admin/invitation-list';
import type { PendingInvitation } from '@/components/admin/invitation-list';
import InviteForm from '@/components/admin/invite-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { EditorSummary } from '@/types/admin';
import type { ReviewMode } from '@/types/submissions';

type Reviewer = {
    id: number;
    name: string;
    email: string;
    affiliation: string | null;
    expertise: string | null;
    assigned: number;
    done: number;
    declined: number;
    late: number;
};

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

type ImportRow = {
    name: string;
    email: string;
    expertise: string;
    state: 'ready' | 'invited' | 'member' | 'duplicate' | 'invalid';
};

const importStates: Record<ImportRow['state'], string> = {
    ready: 'À inviter',
    invited: 'Déjà invité',
    member: 'Déjà membre',
    duplicate: 'En double dans le fichier',
    invalid: 'Adresse incorrecte',
};

/** Reads a list first; nobody is emailed until the organiser confirms it. */
function ImportSection({
    editor,
    rows,
}: {
    editor: EditorSummary;
    rows: ImportRow[] | null;
}) {
    const form = useForm<{ file: File | null }>({ file: null });
    const url = ReviewersController.previewImport.url(editor.id);

    if (!rows) {
        return (
            <form
                noValidate
                className="grid gap-3 rounded-lg border bg-card p-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post(url, {
                        forceFormData: true,
                        preserveScroll: true,
                    });
                }}
            >
                <Field
                    id="import-file"
                    label="Importer une liste"
                    hint="Fichier Excel (.xlsx) ou CSV avec les colonnes Nom, E-mail et, si possible, Expertise. Vous vérifierez la liste avant tout envoi."
                    error={form.errors.file}
                >
                    <Input
                        id="import-file"
                        type="file"
                        accept=".xlsx,.csv,.txt"
                        aria-describedby="import-file-hint"
                        onChange={(event) =>
                            form.setData(
                                'file',
                                event.target.files?.[0] ?? null,
                            )
                        }
                    />
                </Field>
                <Button
                    type="submit"
                    variant="outline"
                    className="w-fit"
                    disabled={!form.data.file || form.processing}
                >
                    Vérifier la liste
                </Button>
            </form>
        );
    }

    const ready = rows.filter((row) => row.state === 'ready').length;

    return (
        <section
            aria-labelledby="import"
            className="grid gap-4 rounded-lg border bg-card p-4"
        >
            <div>
                <h3 id="import" className="font-semibold">
                    Vérifiez la liste importée
                </h3>
                <p className="text-sm text-muted-foreground">
                    {ready === 0
                        ? 'Aucune nouvelle personne à inviter.'
                        : `${ready} invitation${ready > 1 ? 's' : ''} à envoyer sur ${rows.length} ligne${rows.length > 1 ? 's' : ''}.`}
                </p>
            </div>
            <div className="max-h-96 overflow-auto rounded-md border">
                <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-muted text-start">
                        <tr>
                            <th className="p-2 text-start font-medium">Nom</th>
                            <th className="p-2 text-start font-medium">
                                E-mail
                            </th>
                            <th className="p-2 text-start font-medium">
                                Expertise
                            </th>
                            <th className="p-2 text-start font-medium">État</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y">
                        {rows.map((row, index) => (
                            <tr
                                key={index}
                                className={
                                    row.state === 'ready'
                                        ? undefined
                                        : 'text-muted-foreground'
                                }
                            >
                                <td className="p-2">{row.name}</td>
                                <td className="p-2">{row.email}</td>
                                <td className="p-2">{row.expertise}</td>
                                <td className="p-2 whitespace-nowrap">
                                    {importStates[row.state]}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex flex-wrap gap-2">
                <Button
                    disabled={ready === 0}
                    onClick={() =>
                        router.put(
                            ReviewersController.confirmImport.url(editor.id),
                            {},
                            { preserveScroll: true },
                        )
                    }
                >
                    Envoyer {ready} invitation{ready > 1 ? 's' : ''}
                </Button>
                <Button
                    variant="ghost"
                    onClick={() =>
                        router.delete(
                            ReviewersController.cancelImport.url(editor.id),
                            { preserveScroll: true },
                        )
                    }
                >
                    Annuler l’import
                </Button>
            </div>
        </section>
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
    import: importRows,
}: {
    editor: EditorSummary;
    reviewers: Reviewer[];
    invitations: PendingInvitation[];
    reviewMode: ReviewMode;
    /** A list that was read and waits for the organiser's go-ahead. */
    import: ImportRow[] | null;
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
                    <InviteForm
                        url={ReviewersController.invite.url(editor.id)}
                    />
                    <ImportSection editor={editor} rows={importRows} />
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
                                            {reviewer.affiliation &&
                                                ` · ${reviewer.affiliation}`}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {reviewer.expertise
                                                ? `Expertise : ${reviewer.expertise}`
                                                : 'Expertise non renseignée'}
                                        </p>
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        {reviewer.done}/{reviewer.assigned}{' '}
                                        évaluation
                                        {reviewer.assigned > 1 ? 's' : ''}{' '}
                                        rendue
                                        {reviewer.done > 1 ? 's' : ''}
                                        {reviewer.declined > 0 &&
                                            `, ${reviewer.declined} déclinée${reviewer.declined > 1 ? 's' : ''}`}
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

                <InvitationList
                    invitations={invitations}
                    inviteUrl={ReviewersController.invite.url(editor.id)}
                    revokeUrl={(invitation) =>
                        ReviewersController.revoke.url({
                            conference: editor.id,
                            invitation,
                        })
                    }
                />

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
