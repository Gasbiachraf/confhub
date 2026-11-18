export type SubmissionStatus =
    | 'submitted'
    | 'under_review'
    | 'accepted'
    | 'rejected'
    | 'withdrawn';

export type Recommendation = 'accept' | 'reject';

export type ReviewMode = 'single_blind' | 'double_blind';

export type PaperAuthor = {
    name: string;
    email: string;
    affiliation: string | null;
};

/** What every audience may see of a paper (SubmissionPresenter::paper). */
type Paper = {
    id: number;
    number: number;
    title: string;
    abstract: string;
    keywords: string | null;
    topic: string | null;
    status: SubmissionStatus;
    submittedAt: string | null;
    decidedAt: string | null;
    paperUrl: string;
    finalUrl: string | null;
    finalSubmittedAt: string | null;
};

export type AuthorPaper = Paper & {
    authors: PaperAuthor[];
    decisionMessage: string | null;
    reviews: { label: number; score: number | null; comments: string | null }[];
};

export type ReviewerPaper = Paper & {
    /** Null in double blind. */
    authors: PaperAuthor[] | null;
    blind: boolean;
};

export type AdminReview = {
    id: number;
    reviewer: { id: number; name: string; email: string };
    dueOn: string;
    submittedAt: string | null;
    score: number | null;
    recommendation: Recommendation | null;
    comments: string | null;
    confidentialComments: string | null;
};

export type AdminPaper = Paper & {
    authors: PaperAuthor[];
    submitter: { name: string; email: string };
    decisionMessage: string | null;
    reviews: AdminReview[];
};

export type AdminPaperRow = {
    id: number;
    number: number;
    title: string;
    topic: string | null;
    authors: string;
    status: SubmissionStatus;
    submittedAt: string | null;
    reviewsAssigned: number;
    reviewsDone: number;
    averageScore: number | null;
    hasFinal: boolean;
};

export type OwnReview = {
    id: number;
    dueOn: string;
    submittedAt: string | null;
    score: number | null;
    recommendation: Recommendation | null;
    comments: string | null;
    confidentialComments: string | null;
};
