import type { ReactNode } from 'react';
import InputError from '@/components/input-error';

/** A checkbox with its explanation, the whole line being clickable. */
export default function CheckField({
    id,
    label,
    hint,
    checked,
    onChange,
    error,
}: {
    id: string;
    label: string;
    hint?: ReactNode;
    checked: boolean;
    onChange: (checked: boolean) => void;
    error?: string;
}) {
    return (
        <div className="grid gap-1">
            <label
                htmlFor={id}
                className="flex w-fit cursor-pointer items-start gap-3"
            >
                <input
                    id={id}
                    type="checkbox"
                    className="mt-1 size-4 accent-primary"
                    checked={checked}
                    onChange={(event) => onChange(event.target.checked)}
                />
                <span>
                    <span className="block text-sm font-medium">{label}</span>
                    {hint && (
                        <span className="text-sm text-muted-foreground">
                            {hint}
                        </span>
                    )}
                </span>
            </label>
            <InputError message={error} />
        </div>
    );
}
