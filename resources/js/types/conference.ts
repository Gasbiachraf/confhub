export type Locale = 'fr' | 'en' | 'ar';

export type ConferenceSummary = {
    acronym: string;
    name: string;
    tagline: string | null;
    path: string;
    published: boolean;
    accentColor: string;
    coverImage: string | null;
    locale: Locale;
    locales: Locale[];
    direction: 'ltr' | 'rtl';
    currency: string;
    contactEmail: string | null;
    venue: string | null;
    city: string | null;
    startsOn: string;
    endsOn: string;
    submissionsOpen: boolean;
    establishment: { name: string; website: string | null };
};

export type KeyDate = {
    key: 'submission' | 'notification' | 'finalVersion' | 'event';
    date: string;
};

export type Topic = { id: number; name: string; description: string | null };

export type Fee = {
    id: number;
    category: 'student' | 'researcher' | 'industrial';
    amount: number;
    description: string | null;
};

export type CommitteeMember = {
    id: number;
    name: string;
    affiliation: string | null;
    country: string | null;
    role: string | null;
};

export type Committee = {
    id: number;
    type: 'organisation' | 'scientific' | 'programme';
    members: CommitteeMember[];
};

export type ProgrammeSession = {
    id: number;
    startsAt: string;
    endsAt: string;
    type: 'ceremony' | 'keynote' | 'session' | 'workshop' | 'break';
    title: string;
    speaker: string | null;
    location: string | null;
    description: string | null;
};

export type ProgrammeDay = { date: string; sessions: ProgrammeSession[] };

export type Monument = {
    id: number;
    name: string;
    description: string | null;
    image: string | null;
};
