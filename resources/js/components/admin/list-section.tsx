import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/** A titled list of rows with its "add" button. */
export default function ListSection({
    id,
    title,
    intro,
    addLabel,
    onAdd,
    children,
}: {
    id: string;
    title: string;
    intro: string;
    addLabel: string;
    onAdd: () => void;
    children: ReactNode;
}) {
    return (
        <section aria-labelledby={id} className="grid gap-3">
            <div className="border-b pb-2">
                <h3 id={id} className="text-base font-semibold">
                    {title}
                </h3>
                <p className="text-sm text-muted-foreground">{intro}</p>
            </div>
            <ol className="grid gap-3 empty:hidden">{children}</ol>
            <Button
                type="button"
                variant="outline"
                className="w-fit"
                onClick={onAdd}
            >
                <Plus className="size-4" aria-hidden="true" />
                {addLabel}
            </Button>
        </section>
    );
}
