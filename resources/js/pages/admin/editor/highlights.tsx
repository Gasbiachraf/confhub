import { Head, useForm } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import HighlightsController from '@/actions/App/Http/Controllers/Admin/Editor/HighlightsController';
import ImagesController from '@/actions/App/Http/Controllers/Admin/Editor/ImagesController';
import EditorForm from '@/components/admin/editor-form';
import { Field, selectClassName, TextField } from '@/components/admin/field';
import ImageUpload from '@/components/admin/image-upload';
import ListRow from '@/components/admin/list-row';
import TranslatableField from '@/components/admin/translatable-field';
import { Button } from '@/components/ui/button';
import { move, newRowKey } from '@/lib/admin';
import type { EditorSummary, FormErrors, Translations } from '@/types/admin';
import type { Partner } from '@/types/conference';

type Row = { _key: string; id: number | null };
type SpeakerRow = Row & {
    name: string;
    affiliation: string | null;
    country: string | null;
    talk_title: Translations;
    bio: Translations;
    image: string | null;
};
type SessionRow = Row & {
    title: Translations;
    description: Translations;
    chair: string | null;
    chair_affiliation: string | null;
    contact_email: string | null;
};
type PartnerRow = Row & {
    name: string;
    website: string | null;
    kind: Partner['kind'];
    image: string | null;
};
type HighlightsData = {
    speakers: SpeakerRow[];
    special_sessions: SessionRow[];
    partners: PartnerRow[];
};
type Saved<T> = Omit<T, '_key'>[];
type Highlights = {
    speakers: Saved<SpeakerRow>;
    special_sessions: Saved<SessionRow>;
    partners: Saved<PartnerRow>;
};

const partnerKinds: { value: Partner['kind']; label: string }[] = [
    { value: 'organiser', label: 'Organisateur' },
    { value: 'technical', label: 'Partenaire technique' },
    { value: 'sponsor', label: 'Sponsor' },
];

function ListSection({
    id,
    title,
    intro,
    addLabel,
    onAdd,
    children,
}: {
    id: string;
    title: string;
    intro: string;
    addLabel: string;
    onAdd: () => void;
    children: ReactNode;
}) {
    return (
        <section aria-labelledby={id} className="grid gap-3">
            <div className="border-b pb-2">
                <h3 id={id} className="text-base font-semibold">
                    {title}
                </h3>
                <p className="text-sm text-muted-foreground">{intro}</p>
            </div>
            <ol className="grid gap-3 empty:hidden">{children}</ol>
            <Button
                type="button"
                variant="outline"
                className="w-fit"
                onClick={onAdd}
            >
                <Plus className="size-4" aria-hidden="true" />
                {addLabel}
            </Button>
        </section>
    );
}

function HighlightsForm({
    editor,
    initial,
}: {
    editor: EditorSummary;
    initial: HighlightsData;
}) {
    const form = useForm<HighlightsData>(initial);
    const errors = form.errors as FormErrors;
    const { speakers, special_sessions: sessions, partners } = form.data;
    const shared = {
        locales: editor.locales,
        mainLocale: editor.defaultLocale,
        errors,
    };

    // One set of list operations for the three lists.
    const list = <K extends keyof HighlightsData>(key: K) => {
        type Item = HighlightsData[K][number];
        const items = form.data[key] as Item[];
        const set = (next: Item[]) =>
            form.setData({ ...form.data, [key]: next });

        return {
            add: (item: Item) => set([...items, item]),
            update: (index: number, patch: Partial<Item>) =>
                set(
                    items.map((item, i) =>
                        i === index ? { ...item, ...patch } : item,
                    ),
                ),
            row: (index: number) => ({
                index,
                count: items.length,
                onMove: (offset: -1 | 1) => set(move(items, index, offset)),
                onRemove: () => set(items.filter((_, i) => i !== index)),
            }),
        };
    };

    const speakerList = list('speakers');
    const sessionList = list('special_sessions');
    const partnerList = list('partners');

    const imageReason = (id: number | null) =>
        id === null
            ? 'Enregistrez d’abord cette ligne pour ajouter son image.'
            : form.isDirty
              ? 'Enregistrez d’abord vos modifications pour changer l’image.'
              : undefined;

    return (
        <EditorForm
            title="Invités et partenaires"
            description="Conférenciers invités, sessions spéciales et partenaires. Une liste vide n’apparaît pas sur le site."
            isDirty={form.isDirty}
            processing={form.processing}
            errors={errors}
            onReset={() => form.reset()}
            onSubmit={() =>
                form.put(HighlightsController.update.url(editor.id), {
                    preserveScroll: true,
                })
            }
        >
            <ListSection
                id="speakers"
                title="Conférenciers invités"
                intro="Ils ont leur propre page, avec photo et présentation."
                addLabel="Ajouter un conférencier"
                onAdd={() =>
                    speakerList.add({
                        _key: newRowKey(),
                        id: null,
                        name: '',
                        affiliation: '',
                        country: '',
                        talk_title: {},
                        bio: {},
                        image: null,
                    })
                }
            >
                {speakers.map((speaker, index) => {
                    const path = `speakers.${index}`;

                    return (
                        <ListRow
                            key={speaker._key}
                            title={speaker.name || `Conférencier ${index + 1}`}
                            {...speakerList.row(index)}
                        >
                            <div className="grid gap-4 sm:grid-cols-3">
                                <TextField
                                    id={`${speaker._key}-name`}
                                    label="Nom"
                                    required
                                    value={speaker.name}
                                    error={errors[`${path}.name`]}
                                    onChange={(event) =>
                                        speakerList.update(index, {
                                            name: event.target.value,
                                        })
                                    }
                                />
                                <TextField
                                    id={`${speaker._key}-affiliation`}
                                    label="Affiliation"
                                    optional
                                    value={speaker.affiliation ?? ''}
                                    error={errors[`${path}.affiliation`]}
                                    onChange={(event) =>
                                        speakerList.update(index, {
                                            affiliation: event.target.value,
                                        })
                                    }
                                />
                                <TextField
                                    id={`${speaker._key}-country`}
                                    label="Pays"
                                    optional
                                    value={speaker.country ?? ''}
                                    error={errors[`${path}.country`]}
                                    onChange={(event) =>
                                        speakerList.update(index, {
                                            country: event.target.value,
                                        })
                                    }
                                />
                            </div>
                            <TranslatableField
                                {...shared}
                                id={`${speaker._key}-talk`}
                                label="Titre de l’intervention"
                                inline
                                value={speaker.talk_title}
                                onChange={(talk_title) =>
                                    speakerList.update(index, { talk_title })
                                }
                                errorKey={`${path}.talk_title`}
                            />
                            <TranslatableField
                                {...shared}
                                id={`${speaker._key}-bio`}
                                label="Présentation"
                                multiline
                                value={speaker.bio}
                                onChange={(bio) =>
                                    speakerList.update(index, { bio })
                                }
                                errorKey={`${path}.bio`}
                            />
                            <ImageUpload
                                label="Photo"
                                aspect="aspect-square"
                                className="max-w-48"
                                hint="JPEG, PNG ou WebP, de préférence carrée."
                                image={speaker.image}
                                uploadUrl={
                                    speaker.id
                                        ? ImagesController.storeSpeaker.url({
                                              conference: editor.id,
                                              speaker: speaker.id,
                                          })
                                        : ''
                                }
                                disabledReason={imageReason(speaker.id)}
                            />
                        </ListRow>
                    );
                })}
            </ListSection>

            <ListSection
                id="special-sessions"
                title="Sessions spéciales"
                intro="Les auteurs peuvent rattacher leur article à l’une d’elles en le soumettant."
                addLabel="Ajouter une session spéciale"
                onAdd={() =>
                    sessionList.add({
                        _key: newRowKey(),
                        id: null,
                        title: {},
                        description: {},
                        chair: '',
                        chair_affiliation: '',
                        contact_email: '',
                    })
                }
            >
                {sessions.map((session, index) => {
                    const path = `special_sessions.${index}`;

                    return (
                        <ListRow
                            key={session._key}
                            title={
                                session.title[editor.defaultLocale] ||
                                `Session spéciale ${index + 1}`
                            }
                            {...sessionList.row(index)}
                        >
                            <TranslatableField
                                {...shared}
                                id={`${session._key}-title`}
                                label="Titre"
                                required
                                inline
                                value={session.title}
                                onChange={(title) =>
                                    sessionList.update(index, { title })
                                }
                                errorKey={`${path}.title`}
                            />
                            <TranslatableField
                                {...shared}
                                id={`${session._key}-description`}
                                label="Description"
                                multiline
                                value={session.description}
                                onChange={(description) =>
                                    sessionList.update(index, { description })
                                }
                                errorKey={`${path}.description`}
                            />
                            <div className="grid gap-4 sm:grid-cols-3">
                                <TextField
                                    id={`${session._key}-chair`}
                                    label="Responsables"
                                    optional
                                    value={session.chair ?? ''}
                                    error={errors[`${path}.chair`]}
                                    onChange={(event) =>
                                        sessionList.update(index, {
                                            chair: event.target.value,
                                        })
                                    }
                                />
                                <TextField
                                    id={`${session._key}-affiliation`}
                                    label="Affiliation"
                                    optional
                                    value={session.chair_affiliation ?? ''}
                                    error={errors[`${path}.chair_affiliation`]}
                                    onChange={(event) =>
                                        sessionList.update(index, {
                                            chair_affiliation:
                                                event.target.value,
                                        })
                                    }
                                />
                                <TextField
                                    id={`${session._key}-email`}
                                    label="E-mail de contact"
                                    type="email"
                                    optional
                                    value={session.contact_email ?? ''}
                                    error={errors[`${path}.contact_email`]}
                                    onChange={(event) =>
                                        sessionList.update(index, {
                                            contact_email: event.target.value,
                                        })
                                    }
                                />
                            </div>
                        </ListRow>
                    );
                })}
            </ListSection>

            <ListSection
                id="partners"
                title="Partenaires"
                intro="Leurs logos apparaissent en bas de la page d’accueil."
                addLabel="Ajouter un partenaire"
                onAdd={() =>
                    partnerList.add({
                        _key: newRowKey(),
                        id: null,
                        name: '',
                        website: '',
                        kind: 'sponsor',
                        image: null,
                    })
                }
            >
                {partners.map((partner, index) => {
                    const path = `partners.${index}`;

                    return (
                        <ListRow
                            key={partner._key}
                            title={partner.name || `Partenaire ${index + 1}`}
                            {...partnerList.row(index)}
                        >
                            <div className="grid gap-4 sm:grid-cols-3">
                                <TextField
                                    id={`${partner._key}-name`}
                                    label="Nom"
                                    required
                                    value={partner.name}
                                    error={errors[`${path}.name`]}
                                    onChange={(event) =>
                                        partnerList.update(index, {
                                            name: event.target.value,
                                        })
                                    }
                                />
                                <Field
                                    id={`${partner._key}-kind`}
                                    label="Rôle"
                                    error={errors[`${path}.kind`]}
                                >
                                    <select
                                        id={`${partner._key}-kind`}
                                        className={selectClassName}
                                        value={partner.kind}
                                        onChange={(event) =>
                                            partnerList.update(index, {
                                                kind: event.target
                                                    .value as Partner['kind'],
                                            })
                                        }
                                    >
                                        {partnerKinds.map((kind) => (
                                            <option
                                                key={kind.value}
                                                value={kind.value}
                                            >
                                                {kind.label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <TextField
                                    id={`${partner._key}-website`}
                                    label="Site web"
                                    type="url"
                                    optional
                                    placeholder="https://"
                                    value={partner.website ?? ''}
                                    error={errors[`${path}.website`]}
                                    onChange={(event) =>
                                        partnerList.update(index, {
                                            website: event.target.value,
                                        })
                                    }
                                />
                            </div>
                            <ImageUpload
                                label="Logo"
                                aspect="aspect-[2/1]"
                                fit="contain"
                                className="max-w-60"
                                hint="PNG ou WebP, sur fond transparent si possible."
                                image={partner.image}
                                uploadUrl={
                                    partner.id
                                        ? ImagesController.storePartner.url({
                                              conference: editor.id,
                                              partner: partner.id,
                                          })
                                        : ''
                                }
                                disabledReason={imageReason(partner.id)}
                            />
                        </ListRow>
                    );
                })}
            </ListSection>
        </EditorForm>
    );
}

const withKeys = <T extends { id: number | null }>(rows: T[]) =>
    rows.map((row) => ({ ...row, _key: `id-${row.id}` }));

export default function HighlightsPage({
    editor,
    highlights,
}: {
    editor: EditorSummary;
    highlights: Highlights;
}) {
    return (
        <>
            <Head title={`Invités et partenaires - ${editor.acronym}`} />
            <HighlightsForm
                key={JSON.stringify(highlights)}
                editor={editor}
                initial={{
                    speakers: withKeys(highlights.speakers),
                    special_sessions: withKeys(highlights.special_sessions),
                    partners: withKeys(highlights.partners),
                }}
            />
        </>
    );
}
