import { Head, router, useForm } from '@inertiajs/react';
import { Eye, Save, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import EmailsController from '@/actions/App/Http/Controllers/Admin/Editor/EmailsController';
import { Field, selectClassName, TextField } from '@/components/admin/field';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatAdminDay } from '@/lib/admin';
import type { EditorSummary } from '@/types/admin';

type Audience = {
    value: string;
    label: string;
    count: number;
    variables: string[];
};
type Template = { id: number; name: string; subject: string; body: string };
type Starter = {
    name: string;
    audience: string;
    subject: string;
    body: string;
};
type Preview = { to: string; subject: string; body: string };
type SentEmail = {
    id: number;
    subject: string;
    body: string;
    audience: string;
    recipients: number;
    sender: string | null;
    sentAt: string | null;
};

const variableLabels: Record<string, string> = {
    nom: 'nom du destinataire',
    conference: 'sigle de la conférence',
    site: 'adresse du site',
    numero: 'numéro de l’article',
    titre: 'titre de l’article',
    lien: 'lien vers l’article',
    date_finale: 'date limite de la version finale',
};

export default function Emails({
    editor,
    audiences,
    templates,
    starters,
    preview,
    history,
}: {
    editor: EditorSummary;
    audiences: Audience[];
    templates: Template[];
    starters: Starter[];
    preview: Preview | null;
    history: SentEmail[];
}) {
    const form = useForm({ audience: '', subject: '', body: '' });
    const [confirming, setConfirming] = useState(false);
    const [templateId, setTemplateId] = useState('');
    const [naming, setNaming] = useState(false);
    const [name, setName] = useState('');
    const audience = audiences.find(
        (option) => option.value === form.data.audience,
    );
    const count = audience?.count ?? 0;
    const template = templates.find((item) => `t-${item.id}` === templateId);
    const complete =
        audience && form.data.subject.trim() && form.data.body.trim();

    const load = (id: string) => {
        setTemplateId(id);
        const own = templates.find((item) => `t-${item.id}` === id);
        const starter = starters[Number(id.replace('s-', ''))];

        if (own) {
            form.setData({
                ...form.data,
                subject: own.subject,
                body: own.body,
            });
        } else if (id.startsWith('s-') && starter) {
            form.setData({
                audience: starter.audience,
                subject: starter.subject,
                body: starter.body,
            });
        }
    };

    const message = { subject: form.data.subject, body: form.data.body };

    return (
        <>
            <Head title={`E-mails - ${editor.acronym}`} />
            <div className="grid gap-10">
                <div className="grid gap-6">
                    <div>
                        <h2 className="text-xl font-semibold">E-mails</h2>
                        <p className="mt-1 text-muted-foreground">
                            Écrivez à un groupe. Chaque personne reçoit son
                            propre message, sans voir les autres destinataires.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-end gap-2">
                        <Field
                            id="template"
                            label="Partir d’un modèle"
                            className="min-w-64 flex-1"
                        >
                            <select
                                id="template"
                                className={selectClassName}
                                value={templateId}
                                onChange={(event) => load(event.target.value)}
                            >
                                <option value="">Message vide</option>
                                {templates.length > 0 && (
                                    <optgroup label="Vos modèles">
                                        {templates.map((item) => (
                                            <option
                                                key={item.id}
                                                value={`t-${item.id}`}
                                            >
                                                {item.name}
                                            </option>
                                        ))}
                                    </optgroup>
                                )}
                                <optgroup label="Modèles proposés">
                                    {starters.map((starter, index) => (
                                        <option
                                            key={starter.name}
                                            value={`s-${index}`}
                                        >
                                            {starter.name}
                                        </option>
                                    ))}
                                </optgroup>
                            </select>
                        </Field>
                        {template && (
                            <>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                        router.put(
                                            EmailsController.updateTemplate.url(
                                                {
                                                    conference: editor.id,
                                                    emailTemplate: template.id,
                                                },
                                            ),
                                            {
                                                name: template.name,
                                                ...message,
                                            },
                                            {
                                                preserveScroll: true,
                                                preserveState: true,
                                            },
                                        )
                                    }
                                >
                                    Mettre à jour le modèle
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Supprimer le modèle ${template.name}`}
                                    onClick={() => {
                                        if (
                                            window.confirm(
                                                `Supprimer le modèle « ${template.name} » ?`,
                                            )
                                        ) {
                                            router.delete(
                                                EmailsController.destroyTemplate.url(
                                                    {
                                                        conference: editor.id,
                                                        emailTemplate:
                                                            template.id,
                                                    },
                                                ),
                                                {
                                                    preserveScroll: true,
                                                    preserveState: true,
                                                    onSuccess: () =>
                                                        setTemplateId(''),
                                                },
                                            );
                                        }
                                    }}
                                >
                                    <Trash2
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </Button>
                            </>
                        )}
                    </div>

                    <form
                        noValidate
                        className="grid gap-5"
                        onSubmit={(event) => {
                            event.preventDefault();
                            setConfirming(true);
                        }}
                    >
                        <Field
                            id="audience"
                            label="Destinataires"
                            error={form.errors.audience}
                        >
                            <select
                                id="audience"
                                className={selectClassName}
                                value={form.data.audience}
                                onChange={(event) =>
                                    form.setData('audience', event.target.value)
                                }
                            >
                                <option value="" disabled>
                                    Choisir un groupe
                                </option>
                                {audiences.map((option) => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                        disabled={option.count === 0}
                                    >
                                        {option.label} ({option.count})
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <TextField
                            id="subject"
                            label="Objet"
                            maxLength={200}
                            value={form.data.subject}
                            error={form.errors.subject}
                            onChange={(event) =>
                                form.setData('subject', event.target.value)
                            }
                        />
                        <Field
                            id="body"
                            label="Message"
                            error={form.errors.body}
                        >
                            <Textarea
                                id="body"
                                rows={12}
                                value={form.data.body}
                                onChange={(event) =>
                                    form.setData('body', event.target.value)
                                }
                            />
                        </Field>
                        {audience && (
                            <div className="grid gap-2 text-sm">
                                <p className="text-muted-foreground">
                                    Ces mots sont remplacés pour chaque
                                    destinataire. Cliquez pour en ajouter un à
                                    la fin du message.
                                </p>
                                <ul className="flex flex-wrap gap-2">
                                    {audience.variables.map((variable) => (
                                        <li key={variable}>
                                            <button
                                                type="button"
                                                title={variableLabels[variable]}
                                                className="rounded-md border px-2 py-1 font-mono text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                                onClick={() =>
                                                    form.setData(
                                                        'body',
                                                        `${form.data.body}{${variable}}`,
                                                    )
                                                }
                                            >
                                                {`{${variable}}`}
                                                <span className="sr-only">
                                                    {' '}
                                                    ({variableLabels[variable]})
                                                </span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        <div className="flex flex-wrap gap-2">
                            <Button type="submit" disabled={!complete}>
                                <Send className="size-4" aria-hidden="true" />
                                Envoyer
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={!complete || form.processing}
                                onClick={() =>
                                    form.post(
                                        EmailsController.preview.url(editor.id),
                                        {
                                            preserveScroll: true,
                                            preserveState: true,
                                        },
                                    )
                                }
                            >
                                <Eye className="size-4" aria-hidden="true" />
                                Aperçu
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={
                                    !message.subject.trim() ||
                                    !message.body.trim()
                                }
                                onClick={() => setNaming(true)}
                            >
                                <Save className="size-4" aria-hidden="true" />
                                Garder comme modèle
                            </Button>
                        </div>
                    </form>

                    {naming && (
                        <form
                            className="flex flex-wrap items-end gap-2 rounded-lg border bg-card p-4"
                            onSubmit={(event) => {
                                event.preventDefault();
                                router.post(
                                    EmailsController.storeTemplate.url(
                                        editor.id,
                                    ),
                                    { name, ...message },
                                    {
                                        preserveScroll: true,
                                        preserveState: true,
                                        onSuccess: () => {
                                            setNaming(false);
                                            setName('');
                                        },
                                    },
                                );
                            }}
                        >
                            <Field
                                id="template-name"
                                label="Nom du modèle"
                                className="min-w-60 flex-1"
                            >
                                <Input
                                    id="template-name"
                                    autoFocus
                                    required
                                    maxLength={100}
                                    value={name}
                                    onChange={(event) =>
                                        setName(event.target.value)
                                    }
                                />
                            </Field>
                            <Button type="submit">Enregistrer</Button>
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => setNaming(false)}
                            >
                                Annuler
                            </Button>
                        </form>
                    )}

                    {preview && (
                        <section
                            aria-labelledby="preview"
                            className="grid gap-2 rounded-lg border bg-muted/40 p-5"
                        >
                            <h3
                                id="preview"
                                className="text-sm text-muted-foreground"
                            >
                                Aperçu pour {preview.to}
                            </h3>
                            <p className="font-semibold">{preview.subject}</p>
                            <p className="whitespace-pre-line">
                                {preview.body}
                            </p>
                        </section>
                    )}
                </div>

                <section aria-labelledby="history" className="grid gap-3">
                    <h3 id="history" className="text-lg font-semibold">
                        Déjà envoyés
                    </h3>
                    {history.length === 0 ? (
                        <p className="rounded-lg border border-dashed p-6 text-muted-foreground">
                            Aucun e-mail envoyé depuis cette page.
                        </p>
                    ) : (
                        <ul className="divide-y rounded-lg border">
                            {history.map((email) => (
                                <li key={email.id}>
                                    <details className="group p-4">
                                        <summary className="cursor-pointer rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                                            <span className="font-medium">
                                                {email.subject}
                                            </span>
                                            <span className="block ps-4 text-sm text-muted-foreground">
                                                {email.audience},{' '}
                                                {email.recipients} e-mail
                                                {email.recipients > 1
                                                    ? 's'
                                                    : ''}
                                                {email.sentAt &&
                                                    `, le ${formatAdminDay(email.sentAt.slice(0, 10))}`}
                                                {email.sender &&
                                                    `, par ${email.sender}`}
                                            </span>
                                        </summary>
                                        <p className="mt-3 ps-4 text-sm whitespace-pre-line">
                                            {email.body}
                                        </p>
                                    </details>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>

            <Dialog open={confirming} onOpenChange={setConfirming}>
                <DialogContent>
                    <DialogTitle>
                        Envoyer {count} e-mail{count > 1 ? 's' : ''} ?
                    </DialogTitle>
                    <DialogDescription>
                        À : {audience?.label}. Un e-mail envoyé ne peut pas être
                        repris.
                    </DialogDescription>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline">Annuler</Button>
                        </DialogClose>
                        <Button
                            disabled={form.processing}
                            onClick={() =>
                                form.post(
                                    EmailsController.send.url(editor.id),
                                    {
                                        preserveScroll: true,
                                        onSuccess: () => {
                                            form.reset();
                                            setTemplateId('');
                                        },
                                        onFinish: () => setConfirming(false),
                                    },
                                )
                            }
                        >
                            Envoyer
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
