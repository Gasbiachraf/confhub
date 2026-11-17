import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

/**
 * One editable item of a list (topic, monument, member, session) with its
 * reorder and remove controls. Removal only takes effect on save.
 */
export default function ListRow({
    title,
    index,
    count,
    onMove,
    onRemove,
    reorderable = true,
    children,
}: {
    title: string;
    index: number;
    count: number;
    onMove?: (offset: -1 | 1) => void;
    onRemove: () => void;
    reorderable?: boolean;
    children: ReactNode;
}) {
    return (
        <li className="rounded-lg border bg-card p-4">
            <div className="mb-3 flex items-center gap-2">
                <h3 className="min-w-0 flex-1 truncate text-sm font-medium text-muted-foreground">
                    {title}
                </h3>
                {reorderable && onMove && (
                    <>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            disabled={index === 0}
                            onClick={() => onMove(-1)}
                            aria-label={`Monter : ${title}`}
                        >
                            <ArrowUp className="size-4" />
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            disabled={index === count - 1}
                            onClick={() => onMove(1)}
                            aria-label={`Descendre : ${title}`}
                        >
                            <ArrowDown className="size-4" />
                        </Button>
                    </>
                )}
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-destructive"
                    onClick={onRemove}
                    aria-label={`Retirer : ${title}`}
                >
                    <Trash2 className="size-4" />
                </Button>
            </div>
            <div className="grid gap-4">{children}</div>
        </li>
    );
}
