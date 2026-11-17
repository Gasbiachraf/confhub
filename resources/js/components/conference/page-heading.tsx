import type { ReactNode } from 'react';
import Zellige from '@/components/conference/zellige';

export default function PageHeading({
    title,
    children,
}: {
    title: string;
    children?: ReactNode;
}) {
    return (
        <div className="border-b border-c-line bg-c-surface">
            <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
                <Zellige className="pointer-events-none absolute inset-y-0 end-0 hidden h-full w-56 text-c-accent-text opacity-25 sm:block" />
                <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
                    {title}
                </h1>
                {children && (
                    <p className="mt-4 max-w-[60ch] text-lg text-c-muted">
                        {children}
                    </p>
                )}
            </div>
        </div>
    );
}
