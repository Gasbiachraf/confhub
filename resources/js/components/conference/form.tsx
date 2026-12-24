import { FileText, Upload } from 'lucide-react';
import { useId } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Form building blocks for the conference sites, themed with the site's
 * tokens (the back office uses shadcn/ui instead).
 */
export function CField({
    id,
    label,
    hint,
    error,
    optionalLabel,
    className,
    children,
}: {
    id: string;
    label: string;
    hint?: ReactNode;
    error?: string;
    /** Text such as "(optional)", in the site's language. */
    optionalLabel?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid content-start gap-1.5', className)}>
            <label htmlFor={id} className="font-medium">
                {label}
                {optionalLabel && (
                    <span className="ms-1 font-normal text-c-muted">
                        {optionalLabel}
                    </span>
                )}
            </label>
            {children}
            {hint && !error && (
                <p id={`${id}-hint`} className="text-sm text-c-muted">
                    {hint}
                </p>
            )}
            {error && (
                <p id={`${id}-error`} className="text-sm text-c-danger">
                    {error}
                </p>
            )}
        </div>
    );
}

/** aria props tying a control to its hint and error. */
export function describedBy(
    id: string,
    error?: string,
    hint?: unknown,
): { 'aria-invalid'?: true; 'aria-describedby'?: string } {
    if (error) {
        return { 'aria-invalid': true, 'aria-describedby': `${id}-error` };
    }

    return hint ? { 'aria-describedby': `${id}-hint` } : {};
}

/**
 * A large, obvious file picker for one file, a PDF unless told otherwise. The native input stays in the
 * page (visually hidden) so keyboard, screen readers and drag and drop on
 * the input keep working.
 */
export function PdfPicker({
    file,
    onChange,
    chooseLabel,
    changeLabel,
    invalid,
    describedById,
    id,
    accept = 'application/pdf,.pdf',
    placeholder = 'PDF',
}: {
    file: File | null;
    onChange: (file: File | null) => void;
    chooseLabel: string;
    changeLabel: string;
    invalid?: boolean;
    describedById?: string;
    id?: string;
    accept?: string;
    /** Shown until a file is chosen. */
    placeholder?: string;
}) {
    const fallbackId = useId();
    const inputId = id ?? fallbackId;

    return (
        <div
            className={cn(
                'relative flex flex-col items-start gap-3 rounded-xl border-2 border-dashed p-4 sm:flex-row sm:items-center',
                invalid ? 'border-c-danger' : 'border-c-line',
                'focus-within:border-c-accent-text',
            )}
        >
            <span className="flex min-w-0 flex-1 items-center gap-3">
                {file ? (
                    <FileText
                        className="size-6 shrink-0 text-c-accent-text"
                        aria-hidden="true"
                    />
                ) : (
                    <Upload
                        className="size-6 shrink-0 text-c-muted"
                        aria-hidden="true"
                    />
                )}
                <span className="min-w-0">
                    {file ? (
                        <>
                            <span className="block truncate font-medium">
                                {file.name}
                            </span>
                            <span className="text-sm text-c-muted">
                                {(file.size / 1024 / 1024).toLocaleString(
                                    undefined,
                                    { maximumFractionDigits: 1 },
                                )}{' '}
                                MB
                            </span>
                        </>
                    ) : (
                        <span className="text-c-muted">{placeholder}</span>
                    )}
                </span>
            </span>
            <label htmlFor={inputId} className="c-button-quiet cursor-pointer">
                {file ? changeLabel : chooseLabel}
            </label>
            <input
                id={inputId}
                type="file"
                accept={accept}
                className="sr-only"
                aria-invalid={invalid ? true : undefined}
                aria-describedby={describedById}
                onChange={(event) => onChange(event.target.files?.[0] ?? null)}
            />
        </div>
    );
}
