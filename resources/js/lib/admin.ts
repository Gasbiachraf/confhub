import type { Locale } from '@/types/conference';

/** "Conférence Internationale 2027" -> "conference-internationale-2027" */
export function slugify(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60)
        .replace(/-+$/g, '');
}

/** The conference's languages, main language first. */
export function orderedLocales(locales: Locale[], main: Locale): Locale[] {
    return [main, ...locales.filter((locale) => locale !== main)];
}

/** Every calendar day from start to end, as "YYYY-MM-DD". */
export function daysBetween(start: string, end: string): string[] {
    const days: string[] = [];
    const cursor = new Date(`${start}T00:00:00Z`);
    const last = new Date(`${end}T00:00:00Z`);

    while (cursor <= last && days.length < 31) {
        days.push(cursor.toISOString().slice(0, 10));
        cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return days;
}

export const pageCount = (pages: number) =>
    `${pages} page${pages > 1 ? 's' : ''}`;

export function formatAdminDay(
    day: string,
    options: Intl.DateTimeFormatOptions = {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    },
): string {
    return new Intl.DateTimeFormat('fr', {
        ...options,
        timeZone: 'UTC',
    }).format(new Date(`${day}T00:00:00Z`));
}

/** Stable keys for list rows that do not have a database id yet. */
let nextKey = 0;

export function newRowKey(): string {
    nextKey += 1;

    return `new-${nextKey}`;
}

/** Move one item of a list up (-1) or down (+1). */
export function move<T>(items: T[], index: number, offset: -1 | 1): T[] {
    const target = index + offset;

    if (target < 0 || target >= items.length) {
        return items;
    }

    const copy = [...items];
    [copy[index], copy[target]] = [copy[target], copy[index]];

    return copy;
}

/** Number of errors whose path starts with the given prefix. */
export function countErrors(
    errors: Record<string, string | undefined>,
    prefix = '',
): number {
    return Object.keys(errors).filter(
        (key) => errors[key] && key.startsWith(prefix),
    ).length;
}
