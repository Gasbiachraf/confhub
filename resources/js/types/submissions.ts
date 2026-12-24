export type SubmissionStatus =
    | 'submitted'
    | 'under_review'
    | 'revision_requested'
    | 'accepted'
    | 'rejected'
    | 'withdrawn';

export type Recommendation =
    | 'accept'
    | 'minor_revision'
    | 'major_revision'
    | 'reject';

export type ReviewMode = 'single_blind' | 'double_blind';

export type Presentation = 'oral' | 'poster' | 'online';

export type Criterion = 'originality' | 'quality' | 'clarity' | 'significance';

export type CriteriaScores = Partial<Record<Criterion, number>>;

export type CopyrightStatus = 'pending' | 'approved' | 'returned';

export type PaperAuthor = {
    name: string;
    email: string;
    affiliation: string | null;
    corresponding?: boolean;
};

export type Annex = { id: number; name: string; size: number; url: string };

/** One request for changes, and the author's answer once it arrives. */
export type PaperRevision = {
    round: number;
    kind: 'minor' | 'major';
    message: string | null;
    dueOn: string;
    late: boolean;
    response: string | null;
    submittedAt: string | null;
    previousUrl: string | null;
};

/** What every audience may see of a paper (SubmissionPresenter::paper). */
type Paper = {
    id: number;
    number: number;
    title: string;
    abstract: string;
    keywords: string | null;
    topic: string | null;
    specialSession: string | null;
    presentation: Presentation | null;
    status: SubmissionStatus;
    round: number;
    pages: number | null;
    submittedAt: string | null;
    decidedAt: string | null;
    /** Null while only the abstract was sent. */
    paperUrl: string | null;
    finalUrl: string | null;
    finalSubmittedAt: string | null;
    annexes: Annex[];
    revisions: PaperRevision[];
};

export type AuthorReview = {
    round: number;
    label: number;
    score: number | null;
    criteria: CriteriaScores | null;
    comments: string | null;
};

export type AuthorPaper = Paper & {
    authors: PaperAuthor[];
    decisionMessage: string | null;
    reviews: AuthorReview[];
};

export type ReviewerPaper = Paper & {
    /** Null in double blind. */
    authors: PaperAuthor[] | null;
    blind: boolean;
};

export type AdminReview = {
    id: number;
    round: number;
    reviewer: { id: number; name: string; email: string };
    dueOn: string;
    submittedAt: string | null;
    declinedAt: string | null;
    declineReason: string | null;
    score: number | null;
    criteria: CriteriaScores | null;
    confidence: number | null;
    recommendation: Recommendation | null;
    comments: string | null;
    confidentialComments: string | null;
};

export type AdminPaper = Paper & {
    authors: PaperAuthor[];
    submitter: { name: string; email: string };
    originalityAcceptedAt: string | null;
    tags: string[];
    finalPages: number | null;
    decisionMessage: string | null;
    copyright: {
        status: CopyrightStatus | null;
        note: string | null;
        url: string | null;
        submittedAt: string | null;
    };
    registrations: {
        number: number;
        name: string;
        status: RegistrationStatus;
    }[];
    reviews: AdminReview[];
};

export type AdminPaperRow = {
    id: number;
    number: number;
    title: string;
    topic: string | null;
    authors: string;
    status: SubmissionStatus;
    round: number;
    tags: string[];
    submittedAt: string | null;
    reviewsAssigned: number;
    reviewsDone: number;
    averageScore: number | null;
    hasPaper: boolean;
    hasFinal: boolean;
    /** Numbers of papers with the same title. */
    copyOf: number[];
};

export type OwnReview = {
    id: number;
    round: number;
    dueOn: string;
    submittedAt: string | null;
    score: number | null;
    criteria: CriteriaScores;
    confidence: number | null;
    recommendation: Recommendation | null;
    comments: string | null;
    confidentialComments: string | null;
};

export type RegistrationStatus =
    | 'pending'
    | 'confirmed'
    | 'declined'
    | 'cancelled';
