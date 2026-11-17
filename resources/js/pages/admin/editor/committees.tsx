import { Head, useForm } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import CommitteesController from '@/actions/App/Http/Controllers/Admin/Editor/CommitteesController';
import EditorForm from '@/components/admin/editor-form';
import { TextField } from '@/components/admin/field';
import ListRow from '@/components/admin/list-row';
import TranslatableField from '@/components/admin/translatable-field';
import { Button } from '@/components/ui/button';
import { countErrors, move, newRowKey } from '@/lib/admin';
import type { EditorSummary, FormErrors, Translations } from '@/types/admin';
import type { Committee } from '@/types/conference';

type CommitteeType = Committee['type'];
type Member = {
    _key: string;
    id: number | null;
    name: string;
    affiliation: string | null;
    country: string | null;
    role: Translations;
};
type CommitteesData = { committees: Record<CommitteeType, Member[]> };

const types: { key: CommitteeType; label: string }[] = [
    { key: 'organisation', label: 'Comité d’organisation' },
    { key: 'scientific', label: 'Comité scientifique' },
    { key: 'programme', label: 'Comité de programme' },
];

function CommitteesForm({
    editor,
    initial,
}: {
    editor: EditorSummary;
    initial: CommitteesData;
}) {
    const form = useForm<CommitteesData>(initial);
    const errors = form.errors as FormErrors;

    const setMembers = (type: CommitteeType, members: Member[]) =>
        form.setData('committees', {
            ...form.data.committees,
            [type]: members,
        });

    return (
        <EditorForm
            title="Comités"
            description="Les membres affichés sur le site. Un comité sans membre n’apparaît pas. Le rôle (présidence, trésorerie…) est facultatif."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            onSubmit={() =>
                form.put(CommitteesController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            {types.map((type) => {
                const members = form.data.committees[type.key];
                const update = (index: number, patch: Partial<Member>) =>
                    setMembers(
                        type.key,
                        members.map((member, i) =>
                            i === index ? { ...member, ...patch } : member,
                        ),
                    );
                const issues = countErrors(errors, `committees.${type.key}.`);

                return (
                    <section
                        key={type.key}
                        aria-labelledby={`committee-${type.key}`}
                        className="grid gap-3"
                    >
                        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-2">
                            <h3
                                id={`committee-${type.key}`}
                                className="text-base font-semibold"
                            >
                                {type.label}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {members.length === 0
                                    ? 'Aucun membre'
                                    : `${members.length} membre${members.length > 1 ? 's' : ''}`}
                                {issues > 0 && (
                                    <span className="text-red-600 dark:text-red-400">
                                        {' '}
                                        ({issues} à corriger)
                                    </span>
                                )}
                            </p>
                        </div>

                        {members.length > 0 && (
                            <ol className="grid gap-3">
                                {members.map((member, index) => {
                                    const path = `committees.${type.key}.${index}`;

                                    return (
                                        <ListRow
                                            key={member._key}
                                            title={
                                                member.name ||
                                                `Membre ${index + 1}`
                                            }
                                            index={index}
                                            count={members.length}
                                            onMove={(offset) =>
                                                setMembers(
                                                    type.key,
                                                    move(
                                                        members,
                                                        index,
                                                        offset,
                                                    ),
                                                )
                                            }
                                            onRemove={() =>
                                                setMembers(
                                                    type.key,
                                                    members.filter(
                                                        (_, i) => i !== index,
                                                    ),
                                                )
                                            }
                                        >
                                            <div className="grid gap-4 sm:grid-cols-3">
                                                <TextField
                                                    id={`${member._key}-name`}
                                                    label="Nom"
                                                    placeholder="Pr. Salma Bennani"
                                                    value={member.name}
                                                    error={
                                                        errors[`${path}.name`]
                                                    }
                                                    required
                                                    onChange={(event) =>
                                                        update(index, {
                                                            name: event.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                                <TextField
                                                    id={`${member._key}-affiliation`}
                                                    label="Établissement"
                                                    optional
                                                    value={
                                                        member.affiliation ?? ''
                                                    }
                                                    error={
                                                        errors[
                                                            `${path}.affiliation`
                                                        ]
                                                    }
                                                    onChange={(event) =>
                                                        update(index, {
                                                            affiliation:
                                                                event.target
                                                                    .value,
                                                        })
                                                    }
                                                />
                                                <TextField
                                                    id={`${member._key}-country`}
                                                    label="Pays"
                                                    optional
                                                    value={member.country ?? ''}
                                                    error={
                                                        errors[
                                                            `${path}.country`
                                                        ]
                                                    }
                                                    onChange={(event) =>
                                                        update(index, {
                                                            country:
                                                                event.target
                                                                    .value,
                                                        })
                                                    }
                                                />
                                            </div>
                                            <TranslatableField
                                                id={`${member._key}-role`}
                                                label="Rôle"
                                                inline
                                                placeholder="Président"
                                                value={member.role}
                                                onChange={(role) =>
                                                    update(index, { role })
                                                }
                                                locales={editor.locales}
                                                mainLocale={
                                                    editor.defaultLocale
                                                }
                                                errors={errors}
                                                errorKey={`${path}.role`}
                                            />
                                        </ListRow>
                                    );
                                })}
                            </ol>
                        )}

                        <Button
                            type="button"
                            variant="outline"
                            className="w-fit"
                            onClick={() =>
                                setMembers(type.key, [
                                    ...members,
                                    {
                                        _key: newRowKey(),
                                        id: null,
                                        name: '',
                                        affiliation: '',
                                        country: '',
                                        role: {},
                                    },
                                ])
                            }
                        >
                            <UserPlus className="size-4" aria-hidden="true" />
                            Ajouter un membre
                        </Button>
                    </section>
                );
            })}
        </EditorForm>
    );
}

export default function Committees({
    editor,
    committees,
}: {
    editor: EditorSummary;
    committees: Record<CommitteeType, Omit<Member, '_key'>[]>;
}) {
    const initial: CommitteesData = {
        committees: {
            organisation: [],
            scientific: [],
            programme: [],
        },
    };

    for (const type of types) {
        initial.committees[type.key] = (committees[type.key] ?? []).map(
            (member) => ({ ...member, _key: `id-${member.id}` }),
        );
    }

    return (
        <>
            <Head title={`Comités - ${editor.acronym}`} />
            <CommitteesForm
                key={JSON.stringify(committees)}
                editor={editor}
                initial={initial}
            />
        </>
    );
}
