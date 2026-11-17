import { Head, Link, router } from '@inertiajs/react';
import { Check, Circle, Copy } from 'lucide-react';
import { useState } from 'react';
import CityController from '@/actions/App/Http/Controllers/Admin/Editor/CityController';
import CommitteesController from '@/actions/App/Http/Controllers/Admin/Editor/CommitteesController';
import FeesController from '@/actions/App/Http/Controllers/Admin/Editor/FeesController';
import GeneralController from '@/actions/App/Http/Controllers/Admin/Editor/GeneralController';
import ProgrammeController from '@/actions/App/Http/Controllers/Admin/Editor/ProgrammeController';
import PublicationController from '@/actions/App/Http/Controllers/Admin/Editor/PublicationController';
import TopicsController from '@/actions/App/Http/Controllers/Admin/Editor/TopicsController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { useClipboard } from '@/hooks/use-clipboard';
import { cn } from '@/lib/utils';
import type { ChecklistItem, EditorSummary } from '@/types/admin';

const items: Record<
    ChecklistItem['key'],
    { label: string; url: (id: number) => string }
> = {
    topics: { label: 'Au moins un thème', url: TopicsController.edit.url },
    fees: {
        label: 'Au moins un tarif d’inscription',
        url: FeesController.edit.url,
    },
    description: {
        label: 'Une présentation de la conférence',
        url: GeneralController.edit.url,
    },
    committees: { label: 'Les comités', url: CommitteesController.edit.url },
    programme: { label: 'Le programme', url: ProgrammeController.edit.url },
    city: {
        label: 'La présentation de la ville',
        url: CityController.edit.url,
    },
};

function Checklist({
    editor,
    required,
}: {
    editor: EditorSummary;
    required: boolean;
}) {
    return (
        <ul className="grid gap-1">
            {editor.checklist
                .filter((item) => item.required === required)
                .map((item) => (
                    <li
                        key={item.key}
                        className="flex items-center gap-3 py-1.5"
                    >
                        {item.done ? (
                            <Check
                                className="size-4 shrink-0 text-emerald-600"
                                aria-label="fait"
                            />
                        ) : (
                            <Circle
                                className={cn(
                                    'size-4 shrink-0',
                                    required
                                        ? 'text-amber-500'
                                        : 'text-muted-foreground',
                                )}
                                aria-label="à faire"
                            />
                        )}
                        <span
                            className={cn(
                                'flex-1',
                                item.done && 'text-muted-foreground',
                            )}
                        >
                            {items[item.key].label}
                        </span>
                        {!item.done && (
                            <Link
                                href={items[item.key].url(editor.id)}
                                className="text-sm font-medium underline underline-offset-4"
                            >
                                Compléter
                            </Link>
                        )}
                    </li>
                ))}
        </ul>
    );
}

export default function Publication({
    editor,
    publicUrl,
}: {
    editor: EditorSummary;
    publicUrl: string;
}) {
    const [processing, setProcessing] = useState(false);
    const [copied, copy] = useClipboard();
    const visit = {
        onStart: () => setProcessing(true),
        onFinish: () => setProcessing(false),
    };

    return (
        <>
            <Head title={`Publication - ${editor.acronym}`} />
            <div className="grid gap-8">
                <header className="grid gap-1">
                    <h2 className="text-xl font-semibold tracking-tight">
                        Publication
                    </h2>
                    <p className="max-w-[65ch] text-sm text-muted-foreground">
                        {editor.published
                            ? 'Le site est en ligne et visible par tous. Vos modifications y apparaissent dès qu’elles sont enregistrées.'
                            : 'Le site est un brouillon : seuls les membres de votre établissement peuvent le prévisualiser.'}
                    </p>
                </header>

                <section aria-labelledby="address" className="grid gap-2">
                    <h3 id="address" className="text-sm font-medium">
                        Adresse du site
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                        <code className="rounded-md bg-muted px-3 py-2 text-sm break-all">
                            {publicUrl}
                        </code>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => copy(publicUrl)}
                        >
                            {copied === publicUrl ? (
                                <Check className="size-4" aria-hidden="true" />
                            ) : (
                                <Copy className="size-4" aria-hidden="true" />
                            )}
                            {copied === publicUrl ? 'Copiée' : 'Copier'}
                        </Button>
                    </div>
                </section>

                <section aria-labelledby="required" className="grid gap-2">
                    <h3 id="required" className="font-medium">
                        Requis pour publier
                    </h3>
                    <Checklist editor={editor} required />
                </section>

                <section aria-labelledby="recommended" className="grid gap-2">
                    <h3 id="recommended" className="font-medium">
                        Recommandé
                    </h3>
                    <p className="text-sm text-muted-foreground">
                        Facultatif : le site indique simplement que ces
                        informations arriveront bientôt.
                    </p>
                    <Checklist editor={editor} required={false} />
                </section>

                <div className="flex flex-wrap items-center gap-3 border-t pt-6">
                    {editor.published ? (
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline" disabled={processing}>
                                    Dépublier
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogTitle>
                                    Dépublier {editor.acronym} ?
                                </DialogTitle>
                                <DialogDescription>
                                    Le site ne sera plus visible par le public.
                                    Les visiteurs verront une page introuvable
                                    jusqu’à ce que vous le publiiez à nouveau.
                                    Rien n’est supprimé.
                                </DialogDescription>
                                <DialogFooter className="gap-2">
                                    <DialogClose asChild>
                                        <Button variant="ghost">
                                            Garder en ligne
                                        </Button>
                                    </DialogClose>
                                    <Button
                                        variant="destructive"
                                        disabled={processing}
                                        onClick={() =>
                                            router.delete(
                                                PublicationController.destroy.url(
                                                    editor.id,
                                                ),
                                                visit,
                                            )
                                        }
                                    >
                                        Dépublier
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    ) : (
                        <>
                            <Button
                                disabled={!editor.canPublish || processing}
                                onClick={() =>
                                    router.post(
                                        PublicationController.store.url(
                                            editor.id,
                                        ),
                                        {},
                                        visit,
                                    )
                                }
                            >
                                Publier le site
                            </Button>
                            {!editor.canPublish && (
                                <p className="text-sm text-muted-foreground">
                                    Complétez les éléments requis pour pouvoir
                                    publier.
                                </p>
                            )}
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
