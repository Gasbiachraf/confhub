import type { ComponentProps, ReactNode } from 'react';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/** Native select styled like the Input component; accessible and mobile friendly. */
export const selectClassName =
    'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm dark:bg-input/30';

/** A labelled control with an optional hint and its validation error. */
export function Field({
    id,
    label,
    hint,
    error,
    optional,
    className,
    children,
}: {
    id: string;
    label: string;
    hint?: ReactNode;
    error?: string;
    optional?: boolean;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn('grid content-start gap-1.5', className)}>
            <Label htmlFor={id}>
                {label}
                {optional && (
                    <span className="font-normal text-muted-foreground">
                        (facultatif)
                    </span>
                )}
            </Label>
            {children}
            {hint && !error && (
                <p id={`${id}-hint`} className="text-sm text-muted-foreground">
                    {hint}
                </p>
            )}
            <InputError message={error} />
        </div>
    );
}

/** Field + Input in one, for the common case. */
export function TextField({
    id,
    label,
    hint,
    error,
    optional,
    className,
    ...input
}: {
    id: string;
    label: string;
    hint?: ReactNode;
    error?: string;
    optional?: boolean;
    className?: string;
} & Omit<ComponentProps<typeof Input>, 'id' | 'className'>) {
    return (
        <Field
            id={id}
            label={label}
            hint={hint}
            error={error}
            optional={optional}
            className={className}
        >
            <Input
                id={id}
                aria-invalid={error ? true : undefined}
                aria-describedby={hint ? `${id}-hint` : undefined}
                {...input}
            />
        </Field>
    );
}
