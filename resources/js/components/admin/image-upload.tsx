import { router } from '@inertiajs/react';
import { ImageIcon, Trash2, Upload } from 'lucide-react';
import { useId, useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Uploads one image as soon as it is chosen. Kept apart from the section
 * forms: a disabled state (with its reason) prevents an upload, which
 * reloads the page, from discarding unsaved text edits.
 */
export default function ImageUpload({
    label,
    hint,
    image,
    uploadUrl,
    disabledReason,
    className,
    aspect = 'aspect-[16/7]',
    fit = 'cover',
}: {
    label: string;
    hint?: string;
    image: string | null;
    uploadUrl: string;
    disabledReason?: string;
    className?: string;
    aspect?: string;
    /** "contain" shows the whole image, for logos. */
    fit?: 'cover' | 'contain';
}) {
    const id = useId();
    const [error, setError] = useState<string>();
    const [busy, setBusy] = useState(false);
    const disabled = Boolean(disabledReason) || busy;

    const upload = (file: File) =>
        router.post(
            uploadUrl,
            { image: file },
            {
                forceFormData: true,
                preserveScroll: true,
                onStart: () => {
                    setBusy(true);
                    setError(undefined);
                },
                onError: (errors) => setError(errors.image),
                onFinish: () => setBusy(false),
            },
        );

    return (
        <div className={cn('grid gap-2', className)}>
            <p className="text-sm font-medium" id={`${id}-label`}>
                {label}
            </p>
            <div
                className={cn(
                    'relative grid place-items-center overflow-hidden rounded-lg border bg-muted/40',
                    aspect,
                )}
            >
                {image ? (
                    <img
                        src={image}
                        alt=""
                        className={cn(
                            'absolute inset-0 size-full',
                            fit === 'cover'
                                ? 'object-cover'
                                : 'bg-white object-contain p-3',
                        )}
                    />
                ) : (
                    <ImageIcon
                        className="size-8 text-muted-foreground"
                        aria-hidden="true"
                    />
                )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={disabled}
                    asChild={!disabled}
                >
                    {disabled ? (
                        <span>
                            <Upload className="size-4" aria-hidden="true" />
                            {busy
                                ? 'Envoi…'
                                : image
                                  ? 'Remplacer'
                                  : 'Choisir une image'}
                        </span>
                    ) : (
                        <label htmlFor={id} className="cursor-pointer">
                            <Upload className="size-4" aria-hidden="true" />
                            {image ? 'Remplacer' : 'Choisir une image'}
                        </label>
                    )}
                </Button>
                <input
                    id={id}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={disabled}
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
                {image && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={disabled}
                        onClick={() =>
                            router.delete(uploadUrl, { preserveScroll: true })
                        }
                    >
                        <Trash2 className="size-4" aria-hidden="true" />
                        Retirer
                    </Button>
                )}
            </div>
            <p id={`${id}-hint`} className="text-sm text-muted-foreground">
                {disabledReason ?? hint}
            </p>
            <InputError message={error} />
        </div>
    );
}
