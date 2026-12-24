import { TextField } from '@/components/admin/field';
import type { FormErrors } from '@/types/admin';

export type ConferenceDates = {
    /** Optional, and only offered once the conference exists. */
    abstract_deadline?: string | null;
    submission_deadline: string;
    notification_date: string;
    final_version_deadline: string;
    starts_on: string;
    ends_on: string;
};

/**
 * The key dates, in the order they happen, grouped by who they
 * concern: the call for papers, then the event.
 */
export default function DateFields({
    data,
    errors,
    onChange,
}: {
    data: ConferenceDates;
    errors: FormErrors;
    onChange: (field: keyof ConferenceDates, value: string) => void;
}) {
    const field = (
        name: keyof ConferenceDates,
        label: string,
        hint?: string,
        optional = false,
    ) => (
        <TextField
            id={name}
            type="date"
            label={label}
            hint={hint}
            value={data[name] ?? ''}
            error={errors[name]}
            optional={optional}
            required={!optional}
            onChange={(event) => onChange(name, event.target.value)}
        />
    );

    return (
        <div className="grid gap-8">
            <fieldset className="grid gap-4">
                <legend className="mb-3 font-medium">
                    Appel à communications
                </legend>
                <div className="grid gap-4 sm:grid-cols-3">
                    {field(
                        'submission_deadline',
                        'Date limite de soumission',
                        'Dernier jour pour soumettre un article.',
                    )}
                    {field(
                        'notification_date',
                        'Notification aux auteurs',
                        'Annonce des articles acceptés.',
                    )}
                    {field(
                        'final_version_deadline',
                        'Version finale',
                        'Dépôt de la version corrigée.',
                    )}
                </div>
                {data.abstract_deadline !== undefined && (
                    <div className="grid gap-4 sm:grid-cols-3">
                        {field(
                            'abstract_deadline',
                            'Date limite des résumés',
                            'À remplir seulement si le résumé doit arriver avant l’article complet.',
                            true,
                        )}
                    </div>
                )}
            </fieldset>
            <fieldset className="grid gap-4">
                <legend className="mb-3 font-medium">La conférence</legend>
                <div className="grid gap-4 sm:grid-cols-3">
                    {field('starts_on', 'Premier jour')}
                    {field('ends_on', 'Dernier jour')}
                </div>
            </fieldset>
        </div>
    );
}
