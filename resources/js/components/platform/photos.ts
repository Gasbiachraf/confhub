/**
 * Stock photos of the platform pages, stored in public/images/landing.
 * Sizes are the files' own, so the browser reserves the space before they
 * load. Sources and photographers: public/images/landing/CREDITS.md.
 */
export type Photo = { src: string; width: number; height: number };

const photo = (name: string, width: number, height: number): Photo => ({
    src: `/images/landing/${name}.jpg`,
    width,
    height,
});

export const photos = {
    hero: photo('hero-conference', 1920, 1280),
    organisers: photo('organisers', 1200, 800),
    authors: photo('authors', 1200, 800),
    reviewers: photo('reviewers', 1200, 800),
    participants: photo('participants', 1200, 1800),
    fesMadrasa: photo('fes-madrasa', 1400, 2100),
    fesMedina: photo('fes-medina', 1400, 931),
} satisfies Record<string, Photo>;
