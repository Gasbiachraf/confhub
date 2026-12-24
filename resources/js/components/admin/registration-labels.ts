import type { FeeCategory } from '@/types/conference';
import type { RegistrationStatus } from '@/types/submissions';

/** Back-office (French) labels for registrations. */
export const registrationLabels: Record<RegistrationStatus, string> = {
    pending: 'À vérifier',
    confirmed: 'Confirmée',
    declined: 'Refusée',
    cancelled: 'Annulée',
};

export const categoryLabels: Record<FeeCategory, string> = {
    student: 'Étudiant',
    researcher: 'Chercheur',
    industrial: 'Industriel',
    international: 'Participant étranger',
};
