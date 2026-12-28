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
    registrationOpen: boolean;
    hasSpeakers: boolean;
    hasGuidelines: boolean;
    partners: Partner[];
    establishment: { name: string; website: string | null };
};

export type KeyDate = {
    key: 'abstract' | 'submission' | 'notification' | 'finalVersion' | 'event';
    date: string;
};

export type Topic = { id: number; name: string; description: string | null };

export type FeeCategory =
    | 'student'
    | 'researcher'
    | 'industrial'
    | 'international';

export type Fee = {
    id: number;
    category: FeeCategory;
    amount: number;
    /** After the early-bird date; null keeps the same price. */
    lateAmount: number | null;
    secondAmount: number | null;
    secondLateAmount: number | null;
    description: string | null;
};

/** What changes the price a participant pays (ConferencePresenter::feeRules). */
export type FeeRules = {
    currency: string;
    secondCurrency: string | null;
    earlyUntil: string | null;
    late: boolean;
    memberOrganisation: string | null;
    memberDiscount: number | null;
    offersOnline: boolean;
    inPersonExtra: number | null;
    secondInPersonExtra: number | null;
};

export type PaperRules = {
    minPages: number | null;
    maxPages: number | null;
    guidelines: string | null;
    templateUrl: string | null;
    templateName: string | null;
};

export type Speaker = {
    id: number;
    name: string;
    affiliation: string | null;
    country: string | null;
    talkTitle: string | null;
    bio: string | null;
    image: string | null;
};

export type Partner = {
    id: number;
    name: string;
    kind: 'organiser' | 'collaborator' | 'technical' | 'sponsor';
    website: string | null;
    image: string | null;
};

export type SpecialSession = {
    id: number;
    title: string;
    description: string | null;
    chair: string | null;
    chairAffiliation: string | null;
    contactEmail: string | null;
    /** Its places in the programme; empty until it is scheduled. */
    slots: {
        id: number;
        day: string;
        startsAt: string;
        endsAt: string;
        location: string | null;
    }[];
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
    specialSessionId: number | null;
    title: string;
    speaker: string | null;
    location: string | null;
    description: string | null;
    papers: { id: number; title: string; authors: string }[];
};

export type ProgrammeDay = { date: string; sessions: ProgrammeSession[] };

export type Monument = {
    id: number;
    name: string;
    description: string | null;
    image: string | null;
};
