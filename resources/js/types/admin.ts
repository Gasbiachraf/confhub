import type { Locale } from '@/types/conference';

/** A Translatable attribute: one text per locale, any of them possibly missing. */
export type Translations = Partial<Record<Locale, string>>;

export type ChecklistItem = {
    key:
        | 'topics'
        | 'fees'
        | 'description'
        | 'committees'
        | 'programme'
        | 'city';
    section: EditorSection;
    required: boolean;
    done: boolean;
};

export type EditorSection =
    | 'general'
    | 'dates'
    | 'topics'
    | 'fees'
    | 'committees'
    | 'programme'
    | 'city'
    | 'publication'
    | 'submissions'
    | 'reviewers'
    | 'rules'
    | 'highlights'
    | 'schedule'
    | 'registrations'
    | 'emails'
    | 'certificates'
    | 'proceedings'
    | 'team';

export type EditorSummary = {
    id: number;
    acronym: string;
    name: string | null;
    published: boolean;
    path: string;
    locales: Locale[];
    defaultLocale: Locale;
    startsOn: string;
    endsOn: string;
    establishment: string;
    checklist: ChecklistItem[];
    canPublish: boolean;
    /** Papers waiting for a decision. */
    openSubmissions: number;
    /** Registrations waiting for an organiser's answer. */
    pendingRegistrations: number;
    /** Co-organisers do everything except choosing the team. */
    canManageTeam: boolean;
};

/** Validation errors keyed by dotted path, e.g. "topics.0.name.fr". */
export type FormErrors = Record<string, string | undefined>;
