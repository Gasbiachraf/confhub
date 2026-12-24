import { router } from '@inertiajs/react';
import { FileText, Trash2, Upload } from 'lucide-react';
import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';

/**
 * Sends one document as soon as it is chosen, outside the section's form,
 * so that replacing a file never needs the rest of the page to be valid.
 */
export default function DocumentUpload({
    label,
    hint,
    accept,
    name,
    url,
    children,
}: {
    label: string;
    hint: string;
    accept: string;
    /** The current file's name, or null when there is none. */
    name: string | null;
    url: string;
    children?: ReactNode;
}) {
    const id = useId();
    const [error, setError] = useState<string>();
    const [busy, setBusy] = useState(false);

    const upload = (file: File) =>
        router.post(
            url,
            { file },
            {
                forceFormData: true,
                preserveScroll: true,
                onStart: () => {
                    setBusy(true);
                    setError(undefined);
                },
                onError: (errors) => setError(errors.file),
                onFinish: () => setBusy(false),
            },
        );

    return (
        <div className="grid gap-2 rounded-lg border bg-card p-4">
            <p id={`${id}-label`} className="font-medium">
                {label}
            </p>
            <p id={`${id}-hint`} className="text-sm text-muted-foreground">
                {hint}
            </p>
            {children}
            <div className="mt-1 flex flex-wrap items-center gap-2">
                {name && (
                    <Button variant="ghost" size="sm" asChild>
                        <a href={url} target="_blank" rel="noreferrer">
                            <FileText className="size-4" aria-hidden="true" />
                            <span className="max-w-64 truncate">{name}</span>
                        </a>
                    </Button>
                )}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    asChild={!busy}
                >
                    {busy ? (
                        <span>Envoi…</span>
                    ) : (
                        <label htmlFor={id} className="cursor-pointer">
                            <Upload className="size-4" aria-hidden="true" />
                            {name ? 'Remplacer' : 'Choisir un fichier'}
                        </label>
                    )}
                </Button>
                <input
                    id={id}
                    type="file"
                    accept={accept}
                    className="sr-only"
                    disabled={busy}
                    aria-labelledby={`${id}-label`}
                    aria-describedby={`${id}-hint`}
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';

                        if (file) {
                            upload(file);
                        }
                    }}
                />
                {name && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                            router.delete(url, { preserveScroll: true })
                        }
                    >
                        <Trash2 className="size-4" aria-hidden="true" />
                        Retirer
                    </Button>
                )}
            </div>
            <InputError message={error} />
        </div>
    );
}
