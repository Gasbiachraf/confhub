import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import SubmissionsController from '@/actions/App/Http/Controllers/Admin/Editor/SubmissionsController';
import { TextField } from '@/components/admin/field';
import PaperFields, { initialPaper } from '@/components/conference/paper-form';
import type {
    PaperData,
    PaperFormOptions,
} from '@/components/conference/paper-form';
import { Button } from '@/components/ui/button';
import { translator } from '@/lib/conference';
import type { EditorSummary } from '@/types/admin';

const t = translator('fr');

/** Adds a paper received another way, on behalf of its author. */
export default function SubmissionCreate({
    editor,
    ...options
}: PaperFormOptions & { editor: EditorSummary }) {
    const form = useForm<PaperData & { author_email: string }>({
        author_email: '',
        ...initialPaper(options, null, null),
    });
    const errors = form.errors as Record<string, string | undefined>;

    return (
        <>
            <Head title={`Ajouter un article - ${editor.acronym}`} />
            <div className="grid gap-6">
                <Link
                    href={SubmissionsController.index.url(editor.id)}
                    className="inline-flex w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Soumissions
                </Link>
                <div>
                    <h2 className="text-xl font-semibold">
                        Ajouter un article pour un auteur
                    </h2>
                    <p className="mt-1 text-muted-foreground">
                        Pour un article reçu par e-mail ou après la date limite.
                        L’auteur reçoit la confirmation et suit l’article depuis
                        son compte.
                    </p>
                </div>
                <form
                    noValidate
                    className="grid gap-8"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post(SubmissionsController.store.url(editor.id), {
                            forceFormData: true,
                            preserveScroll: true,
                        });
                    }}
                >
                    <TextField
                        id="author_email"
                        label="Compte de l’auteur"
                        type="email"
                        autoComplete="off"
                        hint="L’adresse e-mail avec laquelle l’auteur se connecte."
                        className="sm:max-w-md"
                        value={form.data.author_email}
                        error={errors.author_email}
                        onChange={(event) =>
                            form.setData('author_email', event.target.value)
                        }
                    />
                    <div className="conference-site grid gap-10 rounded-lg border bg-c-paper p-5 text-c-ink sm:p-6">
                        <PaperFields
                            data={form.data}
                            set={(patch) =>
                                form.setData({ ...form.data, ...patch })
                            }
                            errors={errors}
                            options={options}
                            paper={null}
                            askOriginality={false}
                            locale="fr"
                            t={t}
                        />
                    </div>
                    <Button
                        type="submit"
                        className="w-full sm:w-fit"
                        disabled={form.processing}
                    >
                        Ajouter l’article
                    </Button>
                </form>
            </div>
        </>
    );
}
