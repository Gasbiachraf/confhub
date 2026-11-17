import { router } from '@inertiajs/react';
import { AlertCircle } from 'lucide-react';
import { useEffect } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { countErrors } from '@/lib/admin';
import type { FormErrors } from '@/types/admin';

/** Asks before leaving a section with unsaved edits (links, back, reload). */
function useUnsavedChangesGuard(isDirty: boolean) {
    useEffect(() => {
        if (!isDirty) {
            return;
        }

        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
        };

        window.addEventListener('beforeunload', onBeforeUnload);

        const removeListener = router.on('before', (event) => {
            // Saving the form is a PUT/POST; only guard navigation away.
            if (event.detail.visit.method !== 'get') {
                return;
            }

            if (
                !window.confirm(
                    'Vos modifications ne sont pas enregistrées. Quitter cette section quand même ?',
                )
            ) {
                event.preventDefault();
            }
        });

        return () => {
            window.removeEventListener('beforeunload', onBeforeUnload);
            removeListener();
        };
    }, [isDirty]);
}

/**
 * The frame of every editor section: title, the fields, and a save bar that
 * stays at the bottom of the screen while there are unsaved edits.
 */
export default function EditorForm({
    title,
    description,
    isDirty,
    processing,
    errors,
    onSubmit,
    onReset,
    children,
}: {
    title: string;
    description?: ReactNode;
    isDirty: boolean;
    processing: boolean;
    errors: FormErrors;
    onSubmit: () => void;
    onReset: () => void;
    children: ReactNode;
}) {
    useUnsavedChangesGuard(isDirty);
    const errorCount = countErrors(errors);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        onSubmit();
    };

    return (
        <form onSubmit={submit} noValidate className="grid gap-8">
            <header className="grid gap-1">
                <h2 className="text-xl font-semibold tracking-tight">
                    {title}
                </h2>
                {description && (
                    <p className="max-w-[65ch] text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </header>

            {errorCount > 0 && (
                <p
                    role="alert"
                    className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                >
                    <AlertCircle
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    {errorCount === 1
                        ? 'Un champ est à corriger avant d’enregistrer.'
                        : `${errorCount} champs sont à corriger avant d’enregistrer.`}
                </p>
            )}

            {children}

            <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur">
                <p
                    className="me-auto text-sm text-muted-foreground"
                    aria-live="polite"
                >
                    {isDirty ? 'Modifications non enregistrées' : ''}
                </p>
                {isDirty && (
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={onReset}
                        disabled={processing}
                    >
                        Annuler
                    </Button>
                )}
                <Button type="submit" disabled={processing || !isDirty}>
                    {processing ? 'Enregistrement…' : 'Enregistrer'}
                </Button>
            </div>
        </form>
    );
}
