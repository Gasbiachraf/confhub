import { Head, Link, useForm } from '@inertiajs/react';
import { AlertCircle, ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import PageHeading from '@/components/conference/page-heading';
import { CField, PdfPicker, describedBy } from '@/components/conference/form';
import { formatDay, useConference, useT } from '@/lib/conference';
import type { Topic } from '@/types/conference';

type AuthorRow = { name: string; email: string; affiliation: string };

type SubmitForm = {
    topic_id: string;
    title: string;
    abstract: string;
    keywords: string;
    authors: AuthorRow[];
    paper: File | null;
};

const ABSTRACT_MAX = 3000;

export default function Submit({
    open,
    deadline,
    topics,
    author,
    maxFileKb,
}: {
    open: boolean;
    deadline: string;
    topics: Topic[];
    author: { name: string; email: string };
    maxFileKb: number;
}) {
    const conference = useConference();
    const t = useT();
    const deadlineText = formatDay(deadline, conference.locale);

    const form = useForm<SubmitForm>({
        topic_id: topics.length === 1 ? String(topics[0].id) : '',
        title: '',
        abstract: '',
        keywords: '',
        authors: [{ name: author.name, email: author.email, affiliation: '' }],
        paper: null,
    });
    const errors = form.errors as Record<string, string | undefined>;
    const errorCount = Object.values(errors).filter(Boolean).length;
    const authors = form.data.authors;

    const setAuthor = (index: number, patch: Partial<AuthorRow>) =>
        form.setData(
            'authors',
            authors.map((row, i) => (i === index ? { ...row, ...patch } : row)),
        );

    const moveAuthor = (index: number, offset: -1 | 1) => {
        const next = [...authors];
        [next[index], next[index + offset]] = [
            next[index + offset],
            next[index],
        ];
        form.setData('authors', next);
    };

    if (!open) {
        return (
            <>
                <Head title={`${t('submit.title')} - ${conference.acronym}`} />
                <PageHeading title={t('submit.closedTitle')}>
                    {t('submit.closed', { date: deadlineText })}
                </PageHeading>
                <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
                    <Link
                        href={`${conference.path}/submissions`}
                        className="c-button"
                    >
                        {t('nav.mySubmissions')}
                    </Link>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title={`${t('submit.title')} - ${conference.acronym}`} />
            <PageHeading title={t('submit.title')}>
                {t('submit.intro', { date: deadlineText })}
            </PageHeading>

            <form
                noValidate
                className="mx-auto grid max-w-3xl gap-10 px-4 py-10 sm:px-6"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post(`${conference.path}/submissions`, {
                        forceFormData: true,
                        preserveScroll: true,
                    });
                }}
            >
                {errorCount > 0 && (
                    <div
                        role="alert"
                        className="flex items-start gap-3 rounded-xl border border-c-danger/40 bg-c-surface p-4 text-c-danger"
                    >
                        <AlertCircle
                            className="mt-0.5 size-5 shrink-0"
                            aria-hidden="true"
                        />
                        <p className="font-medium">{t('submit.errors')}</p>
                    </div>
                )}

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
                            value={form.data.topic_id}
                            onChange={(event) =>
                                form.setData('topic_id', event.target.value)
                            }
                            {...describedBy('topic', errors.topic_id)}
                        >
                            <option value="" disabled>
                                {t('submit.topicPlaceholder')}
                            </option>
                            {topics.map((topic) => (
                                <option key={topic.id} value={topic.id}>
                                    {topic.name}
                                </option>
                            ))}
                        </select>
                    </CField>

                    <CField
                        id="title"
                        label={t('submit.paperTitle')}
                        error={errors.title}
                    >
                        <input
                            id="title"
                            className="c-input"
                            value={form.data.title}
                            maxLength={250}
                            onChange={(event) =>
                                form.setData('title', event.target.value)
                            }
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
                                <span
                                    aria-hidden="true"
                                    className="tabular-nums"
                                >
                                    {form.data.abstract.length}/{ABSTRACT_MAX}
                                </span>
                            </span>
                        }
                    >
                        <textarea
                            id="abstract"
                            rows={9}
                            className="c-input"
                            value={form.data.abstract}
                            maxLength={ABSTRACT_MAX}
                            onChange={(event) =>
                                form.setData('abstract', event.target.value)
                            }
                            {...describedBy('abstract', errors.abstract, true)}
                        />
                    </CField>

                    <CField
                        id="keywords"
                        label={t('submit.keywords')}
                        optionalLabel={t('submit.optional')}
                        hint={t('submit.keywordsHint')}
                        error={errors.keywords}
                    >
                        <input
                            id="keywords"
                            className="c-input"
                            value={form.data.keywords}
                            maxLength={255}
                            onChange={(event) =>
                                form.setData('keywords', event.target.value)
                            }
                            {...describedBy('keywords', errors.keywords, true)}
                        />
                    </CField>
                </fieldset>

                <fieldset className="grid gap-4">
                    <legend className="font-display text-2xl font-bold">
                        {t('submit.authors')}
                    </legend>
                    <p className="-mt-2 text-c-muted">
                        {t('submit.authorsIntro')}
                    </p>
                    {errors.authors && (
                        <p className="text-sm text-c-danger">
                            {errors.authors}
                        </p>
                    )}

                    <ol className="grid gap-4">
                        {authors.map((row, index) => {
                            const n = index + 1;
                            const key = `authors.${index}`;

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
                                            className="c-focus grid size-10 place-items-center rounded-md text-c-muted hover:text-c-ink disabled:opacity-30"
                                            disabled={index === 0}
                                            onClick={() =>
                                                moveAuthor(index, -1)
                                            }
                                            aria-label={t('submit.moveUp', {
                                                n,
                                            })}
                                        >
                                            <ArrowUp
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            className="c-focus grid size-10 place-items-center rounded-md text-c-muted hover:text-c-ink disabled:opacity-30"
                                            disabled={
                                                index === authors.length - 1
                                            }
                                            onClick={() => moveAuthor(index, 1)}
                                            aria-label={t('submit.moveDown', {
                                                n,
                                            })}
                                        >
                                            <ArrowDown
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </button>
                                        {authors.length > 1 && (
                                            <button
                                                type="button"
                                                className="c-focus grid size-10 place-items-center rounded-md text-c-muted hover:text-c-danger"
                                                onClick={() =>
                                                    form.setData(
                                                        'authors',
                                                        authors.filter(
                                                            (_, i) =>
                                                                i !== index,
                                                        ),
                                                    )
                                                }
                                                aria-label={t(
                                                    'submit.removeAuthor',
                                                    { n },
                                                )}
                                            >
                                                <X
                                                    className="size-4"
                                                    aria-hidden="true"
                                                />
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <CField
                                            id={`author-${index}-name`}
                                            label={t('submit.name')}
                                            error={errors[`${key}.name`]}
                                        >
                                            <input
                                                id={`author-${index}-name`}
                                                className="c-input"
                                                autoComplete={
                                                    index === 0 ? 'name' : 'off'
                                                }
                                                value={row.name}
                                                onChange={(event) =>
                                                    setAuthor(index, {
                                                        name: event.target
                                                            .value,
                                                    })
                                                }
                                                {...describedBy(
                                                    `author-${index}-name`,
                                                    errors[`${key}.name`],
                                                )}
                                            />
                                        </CField>
                                        <CField
                                            id={`author-${index}-email`}
                                            label={t('submit.email')}
                                            error={errors[`${key}.email`]}
                                        >
                                            <input
                                                id={`author-${index}-email`}
                                                type="email"
                                                dir="ltr"
                                                className="c-input"
                                                autoComplete={
                                                    index === 0
                                                        ? 'email'
                                                        : 'off'
                                                }
                                                value={row.email}
                                                onChange={(event) =>
                                                    setAuthor(index, {
                                                        email: event.target
                                                            .value,
                                                    })
                                                }
                                                {...describedBy(
                                                    `author-${index}-email`,
                                                    errors[`${key}.email`],
                                                )}
                                            />
                                        </CField>
                                        <CField
                                            id={`author-${index}-affiliation`}
                                            label={t('submit.affiliation')}
                                            optionalLabel={t('submit.optional')}
                                            error={errors[`${key}.affiliation`]}
                                            className="sm:col-span-2"
                                        >
                                            <input
                                                id={`author-${index}-affiliation`}
                                                className="c-input"
                                                autoComplete={
                                                    index === 0
                                                        ? 'organization'
                                                        : 'off'
                                                }
                                                value={row.affiliation}
                                                onChange={(event) =>
                                                    setAuthor(index, {
                                                        affiliation:
                                                            event.target.value,
                                                    })
                                                }
                                                {...describedBy(
                                                    `author-${index}-affiliation`,
                                                    errors[
                                                        `${key}.affiliation`
                                                    ],
                                                )}
                                            />
                                        </CField>
                                    </div>
                                </li>
                            );
                        })}
                    </ol>

                    {authors.length < 12 && (
                        <button
                            type="button"
                            className="c-button-quiet c-focus w-fit"
                            onClick={() =>
                                form.setData('authors', [
                                    ...authors,
                                    { name: '', email: '', affiliation: '' },
                                ])
                            }
                        >
                            <Plus className="size-4" aria-hidden="true" />
                            {t('submit.addAuthor')}
                        </button>
                    )}
                </fieldset>

                <fieldset className="grid gap-4">
                    <legend className="font-display text-2xl font-bold">
                        {t('submit.file')}
                    </legend>
                    <CField
                        id="paper"
                        label={t('submit.file')}
                        className="[&>label:first-child]:sr-only"
                        hint={t('submit.fileHint', {
                            size: Math.round(maxFileKb / 1024),
                        })}
                        error={errors.paper}
                    >
                        <PdfPicker
                            id="paper"
                            file={form.data.paper}
                            onChange={(file) => form.setData('paper', file)}
                            chooseLabel={t('submit.fileChoose')}
                            changeLabel={t('submit.fileChange')}
                            invalid={Boolean(errors.paper)}
                            describedById={
                                errors.paper ? 'paper-error' : 'paper-hint'
                            }
                        />
                    </CField>
                </fieldset>

                <div className="flex flex-col gap-4 border-t border-c-line pt-8 sm:flex-row sm:items-center">
                    <button
                        type="submit"
                        className="c-button c-focus w-full sm:w-fit"
                        disabled={form.processing}
                    >
                        {t('submit.send')}
                    </button>
                    {form.progress && (
                        <progress
                            className="h-2 w-full max-w-48 accent-c-accent"
                            value={form.progress.percentage}
                            max={100}
                        />
                    )}
                </div>
            </form>
        </>
    );
}
