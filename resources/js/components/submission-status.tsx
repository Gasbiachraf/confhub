import { cn } from '@/lib/utils';
import type {
    Criterion,
    Presentation,
    Recommendation,
    SubmissionStatus,
} from '@/types/submissions';

/** Back-office (French) labels. The public site translates its own. */
export const statusLabels: Record<SubmissionStatus, string> = {
    submitted: 'Enregistré',
    under_review: 'En évaluation',
    revision_requested: 'Révision demandée',
    accepted: 'Accepté',
    rejected: 'Refusé',
    withdrawn: 'Retiré',
};

export const recommendationLabels: Record<Recommendation, string> = {
    accept: 'Accepter',
    minor_revision: 'Révision mineure',
    major_revision: 'Révision majeure',
    reject: 'Refuser',
};

export const scoreLabels: Record<number, string> = {
    1: 'Très faible',
    2: 'Faible',
    3: 'Moyen',
    4: 'Bon',
    5: 'Excellent',
};

export const criterionLabels: Record<Criterion, string> = {
    originality: 'Originalité',
    quality: 'Rigueur scientifique',
    clarity: 'Clarté de la rédaction',
    significance: 'Intérêt pour la conférence',
};

export const confidenceLabels: Record<number, string> = {
    1: 'Très faible',
    2: 'Faible',
    3: 'Moyenne',
    4: 'Élevée',
    5: 'Expert du sujet',
};

export const presentationLabels: Record<Presentation, string> = {
    oral: 'Orale',
    poster: 'Poster',
    online: 'En ligne',
};

const tones: Record<SubmissionStatus, { pill: string; dot: string }> = {
    submitted: {
        pill: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100',
        dot: 'bg-slate-500',
    },
    under_review: {
        pill: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200',
        dot: 'bg-sky-600',
    },
    revision_requested: {
        pill: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
        dot: 'bg-amber-600',
    },
    accepted: {
        pill: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
        dot: 'bg-emerald-600',
    },
    rejected: {
        pill: 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200',
        dot: 'bg-rose-600',
    },
    withdrawn: {
        pill: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
        dot: 'bg-zinc-400',
    },
};

/**
 * A paper's status as a coloured pill. Colours are fixed (not themed) so it
 * reads the same in the back office and on any conference site.
 */
export function SubmissionStatusBadge({
    status,
    label,
    className,
}: {
    status: SubmissionStatus;
    label?: string;
    className?: string;
}) {
    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                tones[status].pill,
                className,
            )}
        >
            <span
                aria-hidden="true"
                className={cn('size-1.5 rounded-full', tones[status].dot)}
            />
            {label ?? statusLabels[status]}
        </span>
    );
}
