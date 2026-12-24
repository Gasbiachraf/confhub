import { ArrowDown, ArrowUp, FileText, Plus, X } from 'lucide-react';
import { useId } from 'react';
import { CField, PdfPicker, describedBy } from '@/components/conference/form';
import type { Translate } from '@/lib/conference';
import { formatDay } from '@/lib/conference';
import type {
    Locale,
    PaperRules,
    SpecialSession,
    Topic,
} from '@/types/conference';
import type { PaperAuthor, Presentation } from '@/types/submissions';

/** What the server sends for any paper form (SubmissionController::formProps). */
export type PaperFormOptions = {
    deadline: string;
    /** Set when the PDF may come after the abstract. */
    paperDeadline: string | null;
    topics: Topic[];
    specialSessions: SpecialSession[];
    presentations: Presentation[];
    rules: PaperRules;
    maxFileKb: number;
    maxAnnexes: number;
    annexTypes: string[];
};

/** A saved paper being corrected (SubmissionPresenter::editable). */
export type EditablePaper = {
    id: number;
    number: number;
    topic_id: number;
    special_session_id: number | null;
    presentation: Presentation | null;
    title: string;
    abstract: string;
    keywords: string | null;
    authors: PaperAuthor[];
    hasFile: boolean;
    annexes: { id: number; name: string }[];
};

type AuthorRow = { name: string; email: string; affiliation: string };

export type PaperData = {
    topic_id: string;
    special_session_id: string;
    presentation: string;
    title: string;
    abstract: string;
    keywords: string;
    authors: AuthorRow[];
    /** Position of the corresponding author in the list. */
    corresponding: number;
    originality: boolean;
    paper: File | null;
    annexes: File[];
    remove_annexes: number[];
};

const ABSTRACT_MAX = 3000;
const AUTHORS_MAX = 12;

export function initialPaper(
    options: PaperFormOptions,
    paper: EditablePaper | null,
    author: { name: string; email: string; affiliation: string | null } | null,
): PaperData {
    const { topics } = options;

    return {
        topic_id: String(
            paper?.topic_id ?? (topics.length === 1 ? topics[0].id : ''),
        ),
        special_session_id: String(paper?.special_session_id ?? ''),
        presentation: paper?.presentation ?? '',
        title: paper?.title ?? '',
        abstract: paper?.abstract ?? '',
        keywords: paper?.keywords ?? '',
        authors: (
            paper?.authors ?? [
                author ?? { name: '', email: '', affiliation: '' },
            ]
        ).map((row) => ({
            name: row.name,
            email: row.email,
            affiliation: row.affiliation ?? '',
        })),
        corresponding: Math.max(
            0,
            paper?.authors.findIndex((row) => row.corresponding) ?? 0,
        ),
        originality: false,
        paper: null,
        annexes: [],
        remove_annexes: [],
    };
}

/** "Between 4 and 8 pages", or null when there is no limit. */
export function pageLimitText(
    limits: { min: number | null; max: number | null },
    t: Translate,
): string | null {
    const { min, max } = limits;

    if (min !== null && max !== null) {
        return t('guidelines.between', { min, max });
    }

    if (max !== null) {
        return t('guidelines.max', { max });
    }

    return min !== null ? t('guidelines.min', { min }) : null;
}

function Authors({
    data,
    set,
    errors,
    t,
}: {
    data: PaperData;
    set: (patch: Partial<PaperData>) => void;
    errors: Record<string, string | undefined>;
    t: Translate;
}) {
    const { authors, corresponding } = data;

    const setAuthor = (index: number, patch: Partial<AuthorRow>) =>
        set({
            authors: authors.map((row, i) =>
                i === index ? { ...row, ...patch } : row,
            ),
        });

    // The corresponding author is a position: it follows its row around.
    const moveAuthor = (index: number, offset: -1 | 1) => {
        const target = index + offset;
        const next = [...authors];
        [next[index], next[target]] = [next[target], next[index]];
        set({
            authors: next,
            corresponding:
                corresponding === index
                    ? target
                    : corresponding === target
                      ? index
                      : corresponding,
        });
    };

    const removeAuthor = (index: number) =>
        set({
            authors: authors.filter((_, i) => i !== index),
            corresponding:
                corresponding === index
                    ? 0
                    : corresponding - (corresponding > index ? 1 : 0),
        });

    const iconButton =
        'c-focus grid size-10 place-items-center rounded-md text-c-muted hover:text-c-ink disabled:opacity-30';

    return (
        <fieldset className="grid gap-4">
            <legend className="font-display text-2xl font-bold">
                {t('submit.authors')}
            </legend>
            <p className="-mt-2 text-c-muted">{t('submit.authorsIntro')}</p>
            {(errors.authors || errors.corresponding) && (
                <p className="text-sm text-c-danger">
                    {errors.authors ?? errors.corresponding}
                </p>
            )}

            <ol className="grid gap-4">
                {authors.map((row, index) => {
                    const n = index + 1;
                    const field = (
                        name: keyof AuthorRow,
                        label: string,
                        optional = false,
                    ) => {
                        const id = `author-${index}-${name}`;
                        const error = errors[`authors.${index}.${name}`];

                        return (
                            <CField
                                id={id}
                                label={label}
                                optionalLabel={
                                    optional ? t('submit.optional') : undefined
                                }
                                error={error}
                                className={
                                    name === 'affiliation'
                                        ? 'sm:col-span-2'
                                        : undefined
                                }
                            >
                                <input
                                    id={id}
                                    type={name === 'email' ? 'email' : 'text'}
                                    dir={name === 'email' ? 'ltr' : undefined}
                                    className="c-input"
                                    autoComplete="off"
                                    value={row[name]}
                                    onChange={(event) =>
                                        setAuthor(index, {
                                            [name]: event.target.value,
                                        })
                                    }
                                    {...describedBy(id, error)}
                                />
                            </CField>
                        );
                    };

                    return (
                        <li
                            key={index}
                            className="rounded-xl border border-c-line bg-c-surface p-4"
                        >
                            <div className="mb-3 flex items-center gap-1">
                                <h3 className="flex-1 font-semibold">
                                    {t('submit.author', { n })}
                                </h3>
                                <button
                                    type="button"
                                    className={iconButton}
                                    disabled={index === 0}
                                    onClick={() => moveAuthor(index, -1)}
                                    aria-label={t('submit.moveUp', { n })}
                                >
                                    <ArrowUp
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </button>
                                <button
                                    type="button"
                                    className={iconButton}
                                    disabled={index === authors.length - 1}
                                    onClick={() => moveAuthor(index, 1)}
                                    aria-label={t('submit.moveDown', { n })}
                                >
                                    <ArrowDown
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </button>
                                {authors.length > 1 && (
                                    <button
                                        type="button"
                                        className={`${iconButton} hover:text-c-danger`}
                                        onClick={() => removeAuthor(index)}
                                        aria-label={t('submit.removeAuthor', {
                                            n,
                                        })}
                                    >
                                        <X
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                    </button>
                                )}
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                {field('name', t('submit.name'))}
                                {field('email', t('submit.email'))}
                                {field(
                                    'affiliation',
                                    t('submit.affiliation'),
                                    true,
                                )}
                            </div>
                            <label className="mt-4 flex w-fit cursor-pointer items-center gap-2">
                                <input
                                    type="radio"
                                    name="corresponding"
                                    className="c-focus size-4 accent-c-accent"
                                    checked={corresponding === index}
                                    onChange={() =>
                                        set({ corresponding: index })
                                    }
                                />
                                {t('submit.corresponding')}
                            </label>
                        </li>
                    );
                })}
            </ol>

            {authors.length < AUTHORS_MAX && (
                <button
                    type="button"
                    className="c-button-quiet c-focus w-fit"
                    onClick={() =>
                        set({
                            authors: [
                                ...authors,
                                { name: '', email: '', affiliation: '' },
                            ],
                        })
                    }
                >
                    <Plus className="size-4" aria-hidden="true" />
                    {t('submit.addAuthor')}
                </button>
            )}
        </fieldset>
    );
}

function Annexes({
    data,
    set,
    saved,
    options,
    error,
    t,
}: {
    data: PaperData;
    set: (patch: Partial<PaperData>) => void;
    saved: EditablePaper['annexes'];
    options: PaperFormOptions;
    error?: string;
    t: Translate;
}) {
    const id = useId();
    const kept = saved.filter(
        (annex) => !data.remove_annexes.includes(annex.id),
    );
    const rows = [
        ...kept.map((annex) => ({
            key: `saved-${annex.id}`,
            name: annex.name,
            remove: () =>
                set({ remove_annexes: [...data.remove_annexes, annex.id] }),
        })),
        ...data.annexes.map((file, index) => ({
            key: `new-${index}-${file.name}`,
            name: file.name,
            remove: () =>
                set({ annexes: data.annexes.filter((_, i) => i !== index) }),
        })),
    ];

    return (
        <div
            role="group"
            aria-labelledby={`${id}-label`}
            className="grid gap-2"
        >
            <p id={`${id}-label`} className="font-medium">
                {t('submit.annexes')}
                <span className="ms-1 font-normal text-c-muted">
                    {t('submit.optional')}
                </span>
            </p>
            {rows.length > 0 && (
                <ul className="divide-y divide-c-line rounded-xl border border-c-line bg-c-surface">
                    {rows.map((row) => (
                        <li
                            key={row.key}
                            className="flex items-center gap-3 ps-4"
                        >
                            <FileText
                                className="size-4 shrink-0 text-c-muted"
                                aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1 truncate">
                                {row.name}
                            </span>
                            <button
                                type="button"
                                className="c-focus grid size-11 place-items-center rounded-md text-c-muted hover:text-c-danger"
                                onClick={row.remove}
                                aria-label={t('submit.annexRemove', {
                                    name: row.name,
                                })}
                            >
                                <X className="size-4" aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {rows.length < options.maxAnnexes && (
                <div className="focus-within:[&>label]:border-c-accent-text">
                    <label
                        htmlFor={id}
                        className="c-button-quiet w-fit cursor-pointer"
                    >
                        <Plus className="size-4" aria-hidden="true" />
                        {t('submit.annexAdd')}
                    </label>
                    <input
                        id={id}
                        type="file"
                        multiple
                        accept={options.annexTypes
                            .map((type) => `.${type}`)
                            .join(',')}
                        className="sr-only"
                        aria-describedby={`${id}-hint`}
                        onChange={(event) => {
                            const files = Array.from(event.target.files ?? []);
                            event.target.value = '';
                            set({ annexes: [...data.annexes, ...files] });
                        }}
                    />
                </div>
            )}
            <p
                id={`${id}-hint`}
                className={
                    error ? 'text-sm text-c-danger' : 'text-sm text-c-muted'
                }
            >
                {error ??
                    t('submit.annexesHint', {
                        max: options.maxAnnexes,
                        types: options.annexTypes.join(', '),
                    })}
            </p>
        </div>
    );
}

/**
 * Every field of a paper. Used by authors on the conference site, to submit
 * and to correct, and by organisers who add a paper for someone.
 */
export default function PaperFields({
    data,
    set,
    errors,
    options,
    paper,
    askOriginality,
    locale,
    t,
}: {
    data: PaperData;
    set: (patch: Partial<PaperData>) => void;
    errors: Record<string, string | undefined>;
    options: PaperFormOptions;
    paper: EditablePaper | null;
    askOriginality: boolean;
    locale: Locale;
    t: Translate;
}) {
    const annexError =
        errors.annexes ??
        Object.entries(errors).find(([key]) => key.startsWith('annexes.'))?.[1];
    const pages = pageLimitText(
        { min: options.rules.minPages, max: options.rules.maxPages },
        t,
    );

    const fileHint = [
        t('submit.fileHint', { size: Math.round(options.maxFileKb / 1024) }),
        pages && `${pages}.`,
        paper?.hasFile
            ? t('submit.fileKeep')
            : options.paperDeadline &&
              t('submit.fileLater', {
                  date: formatDay(options.paperDeadline, locale),
              }),
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <>
            <fieldset className="grid gap-6">
                <legend className="mb-2 font-display text-2xl font-bold">
                    {t('submit.paper')}
                </legend>

                <CField
                    id="topic"
                    label={t('submit.topic')}
                    error={errors.topic_id}
                >
                    <select
                        id="topic"
                        className="c-input"
                        value={data.topic_id}
                        onChange={(event) =>
                            set({ topic_id: event.target.value })
                        }
                        {...describedBy('topic', errors.topic_id)}
                    >
                        <option value="" disabled>
                            {t('submit.topicPlaceholder')}
                        </option>
                        {options.topics.map((topic) => (
                            <option key={topic.id} value={topic.id}>
                                {topic.name}
                            </option>
                        ))}
                    </select>
                </CField>

                {options.specialSessions.length > 0 && (
                    <CField
                        id="special-session"
                        label={t('submit.specialSession')}
                        error={errors.special_session_id}
                    >
                        <select
                            id="special-session"
                            className="c-input"
                            value={data.special_session_id}
                            onChange={(event) =>
                                set({ special_session_id: event.target.value })
                            }
                            {...describedBy(
                                'special-session',
                                errors.special_session_id,
                            )}
                        >
                            <option value="">{t('submit.noSession')}</option>
                            {options.specialSessions.map((session) => (
                                <option key={session.id} value={session.id}>
                                    {session.title}
                                </option>
                            ))}
                        </select>
                    </CField>
                )}

                <CField
                    id="title"
                    label={t('submit.paperTitle')}
                    error={errors.title}
                >
                    <input
                        id="title"
                        className="c-input"
                        value={data.title}
                        maxLength={250}
                        onChange={(event) => set({ title: event.target.value })}
                        {...describedBy('title', errors.title)}
                    />
                </CField>

                <CField
                    id="abstract"
                    label={t('submit.abstract')}
                    error={errors.abstract}
                    hint={
                        <span className="flex justify-between gap-4">
                            <span>{t('submit.abstractHint')}</span>
                            <span aria-hidden="true" className="tabular-nums">
                                {data.abstract.length}/{ABSTRACT_MAX}
                            </span>
                        </span>
                    }
                >
                    <textarea
                        id="abstract"
                        rows={9}
                        className="c-input"
                        value={data.abstract}
                        maxLength={ABSTRACT_MAX}
                        onChange={(event) =>
                            set({ abstract: event.target.value })
                        }
                        {...describedBy('abstract', errors.abstract, true)}
                    />
                </CField>

                <CField
                    id="keywords"
                    label={t('submit.keywords')}
                    hint={t('submit.keywordsHint')}
                    error={errors.keywords}
                >
                    <input
                        id="keywords"
                        className="c-input"
                        value={data.keywords}
                        maxLength={255}
                        onChange={(event) =>
                            set({ keywords: event.target.value })
                        }
                        {...describedBy('keywords', errors.keywords, true)}
                    />
                </CField>

                <CField
                    id="presentation"
                    label={t('submit.presentation')}
                    error={errors.presentation}
                    className="sm:max-w-xs"
                >
                    <select
                        id="presentation"
                        className="c-input"
                        value={data.presentation}
                        onChange={(event) =>
                            set({ presentation: event.target.value })
                        }
                        {...describedBy('presentation', errors.presentation)}
                    >
                        <option value="">{t('submit.noPreference')}</option>
                        {options.presentations.map((presentation) => (
                            <option key={presentation} value={presentation}>
                                {t(`presentation.${presentation}`)}
                            </option>
                        ))}
                    </select>
                </CField>
            </fieldset>

            <Authors data={data} set={set} errors={errors} t={t} />

            <fieldset className="grid gap-6">
                <legend className="mb-2 font-display text-2xl font-bold">
                    {t('submit.file')}
                </legend>
                <CField
                    id="paper"
                    label={t('submit.file')}
                    className="[&>label:first-child]:sr-only"
                    hint={fileHint}
                    error={errors.paper}
                >
                    <PdfPicker
                        id="paper"
                        file={data.paper}
                        onChange={(file) => set({ paper: file })}
                        chooseLabel={t('submit.fileChoose')}
                        changeLabel={t('submit.fileChange')}
                        invalid={Boolean(errors.paper)}
                        describedById={
                            errors.paper ? 'paper-error' : 'paper-hint'
                        }
                    />
                </CField>

                <Annexes
                    data={data}
                    set={set}
                    saved={paper?.annexes ?? []}
                    options={options}
                    error={annexError}
                    t={t}
                />
            </fieldset>

            {askOriginality && (
                <div className="grid gap-1.5 rounded-xl border border-c-line bg-c-surface p-4">
                    <label className="flex cursor-pointer items-start gap-3">
                        <input
                            id="originality"
                            type="checkbox"
                            className="c-focus mt-1 size-4 shrink-0 accent-c-accent"
                            checked={data.originality}
                            onChange={(event) =>
                                set({ originality: event.target.checked })
                            }
                            {...describedBy('originality', errors.originality)}
                        />
                        <span>{t('submit.originality')}</span>
                    </label>
                    {errors.originality && (
                        <p
                            id="originality-error"
                            className="text-sm text-c-danger"
                        >
                            {errors.originality}
                        </p>
                    )}
                </div>
            )}
        </>
    );
}
