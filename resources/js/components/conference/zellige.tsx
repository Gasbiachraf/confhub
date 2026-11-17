import { useId } from 'react';

/**
 * A tiling of eight-pointed stars (khatam), the base figure of Moroccan
 * zellige. Drawn in currentColor so each conference's accent tints it.
 */
export default function Zellige({ className }: { className?: string }) {
    const id = useId();

    return (
        <svg className={className} aria-hidden="true" focusable="false">
            <defs>
                <pattern
                    id={id}
                    width="56"
                    height="56"
                    patternUnits="userSpaceOnUse"
                >
                    <g fill="none" stroke="currentColor" strokeWidth="1.25">
                        <path d="M28 6 50 28 28 50 6 28Z" />
                        <path d="M12.44 12.44h31.12v31.12H12.44Z" />
                        <path d="M28 0v6M28 50v6M0 28h6M50 28h6" />
                        <path d="M0 0l12.44 12.44M56 0 43.56 12.44M0 56l12.44-12.44M56 56 43.56 43.56" />
                    </g>
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${id})`} />
        </svg>
    );
}
