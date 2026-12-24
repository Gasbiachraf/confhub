import { Head, router, useForm, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';
import PageHeading from '@/components/conference/page-heading';
import { CField, describedBy, PdfPicker } from '@/components/conference/form';
import { formatDay, formatMoney, useConference, useT } from '@/lib/conference';
import { cn } from '@/lib/utils';
import type { Fee, FeeCategory, FeeRules } from '@/types/conference';
import type { RegistrationStatus } from '@/types/submissions';

type Attendance = 'in_person' | 'online';

type OwnRegistration = {
    id: number;
    number: number;
    name: string;
    category: FeeCategory;
    attendance: Attendance;
    member: boolean;
    paper: string | null;
    currency: string;
    totalAmount: number;
    status: RegistrationStatus;
    message: string | null;
};

/**
 * The amount to show while the form is filled in. Same rules as
 * App\Support\FeeCalculator, which works out the amount that counts.
 */
function estimate(
    fee: Fee | undefined,
    rules: FeeRules,
    choice: { currency: string; attendance: string; member: boolean },
) {
    const second = choice.currency !== rules.currency;
    const early = second ? fee?.secondAmount : fee?.amount;
    const late = second ? fee?.secondLateAmount : fee?.lateAmount;
    const base = (rules.late ? late : null) ?? early ?? null;

    if (base === null) {
        return null;
    }

    const discount = choice.member
        ? Math.round((base * (rules.memberDiscount ?? 0)) / 100)
        : 0;
    const extra =
        rules.offersOnline && choice.attendance === 'in_person'
            ? ((second ? rules.secondInPersonExtra : rules.inPersonExtra) ?? 0)
            : 0;

    return { base, discount, extra, total: base - discount + extra };
}

function Choice({
    name,
    checked,
    disabled,
    onChange,
    children,
}: {
    name: string;
    checked: boolean;
    disabled?: boolean;
    onChange: () => void;
    children: ReactNode;
}) {
    return (
        <label
            className={cn(
                'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border bg-c-surface px-4 py-2 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-c-accent-text',
                checked ? 'border-c-accent-text font-medium' : 'border-c-line',
                disabled && 'cursor-not-allowed opacity-60',
            )}
        >
            <input
                type="radio"
                name={name}
                className="size-4 accent-c-accent outline-none"
                checked={checked}
                disabled={disabled}
                onChange={onChange}
            />
            {children}
        </label>
    );
}

function MyRegistrations({
    registrations,
    note,
}: {
    registrations: OwnRegistration[];
    note: string | null;
}) {
    const conference = useConference();
    const t = useT();
    const waiting = registrations.some((item) => item.status === 'pending');

    return (
        <section aria-labelledby="mine" className="grid gap-4">
            <h2 id="mine" className="font-display text-2xl font-bold">
                {t('register.mine')}
            </h2>
            <ul className="grid gap-3">
                {registrations.map((item) => (
                    <li
                        key={item.id}
                        className="grid gap-2 rounded-xl border border-c-line bg-c-surface p-5"
                    >
                        <p className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold">
                                {t('register.number', { n: item.number })} ·{' '}
                                {item.name}
                            </span>
                            <span
                                className={cn(
                                    'rounded-full px-3 py-1 text-sm font-medium',
                                    item.status === 'confirmed'
                                        ? 'bg-c-accent text-c-on-accent'
                                        : 'bg-c-paper',
                                )}
                            >
                                {t(`register.${item.status}`)}
                            </span>
                        </p>
                        <p className="text-c-muted">
                            {t(`fee.${item.category}`)} ·{' '}
                            {t(`attendance.${item.attendance}`)} ·{' '}
                            <span className="font-semibold text-c-ink">
                                {formatMoney(
                                    item.totalAmount,
                                    item.currency,
                                    conference.locale,
                                )}
                            </span>
                        </p>
                        {item.paper && <p>{item.paper}</p>}
                        {item.message && (
                            <p className="whitespace-pre-line">
                                {item.message}
                            </p>
                        )}
                        {item.status === 'pending' && (
                            <button
                                type="button"
                                className="c-link c-focus w-fit rounded-sm text-sm"
                                onClick={() =>
                                    router.delete(
                                        `${conference.path}/register/${item.id}`,
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                {t('register.cancel')}
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            {waiting && note && (
                <div className="rounded-xl border-s-4 border-c-accent bg-c-surface p-5">
                    <h3 className="font-semibold">{t('register.howToPay')}</h3>
                    <p className="mt-1 whitespace-pre-line">{note}</p>
                </div>
            )}
        </section>
    );
}

export default function Register({
    open,
    closesOn,
    note,
    fees,
    rules,
    papers,
    participant,
    registrations,
}: {
    open: boolean;
    closesOn: string | null;
    note: string | null;
    fees: Fee[];
    rules: FeeRules;
    papers: { id: number; number: number; title: string }[];
    participant: { name: string; affiliation: string | null };
    registrations: OwnRegistration[];
}) {
    const conference = useConference();
    const t = useT();

    return (
        <>
            <Head title={`${t('register.title')} - ${conference.acronym}`} />
            <PageHeading title={t('register.title')}>
                {open ? t('register.intro') : t('register.closed')}
                {open &&
                    closesOn &&
                    ` ${t('register.closesOn', {
                        date: formatDay(closesOn, conference.locale),
                    })}`}
            </PageHeading>
            <div className="mx-auto grid max-w-3xl gap-12 px-4 py-10 sm:px-6">
                {registrations.length > 0 && (
                    <MyRegistrations
                        registrations={registrations}
                        note={note}
                    />
                )}
                {open && (
                    // A new registration leaves an empty form behind it.
                    <RegisterForm
                        key={registrations.length}
                        {...{ note, fees, rules, papers, participant }}
                        showNote={registrations.length === 0}
                    />
                )}
            </div>
        </>
    );
}

function RegisterForm({
    note,
    showNote,
    fees,
    rules,
    papers,
    participant,
}: {
    note: string | null;
    showNote: boolean;
    fees: Fee[];
    rules: FeeRules;
    papers: { id: number; number: number; title: string }[];
    participant: { name: string; affiliation: string | null };
}) {
    const conference = useConference();
    const t = useT();
    // The link on an accepted paper's page names the paper.
    const asked =
        new URLSearchParams(usePage().url.split('?')[1]).get('paper') ?? '';
    const form = useForm({
        name: participant.name,
        affiliation: participant.affiliation ?? '',
        country: '',
        category: '' as FeeCategory | '',
        attendance: 'in_person' as Attendance,
        currency: rules.currency,
        submission_id: papers.some((paper) => String(paper.id) === asked)
            ? asked
            : '',
        member: false,
        student_proof: null as File | null,
        member_proof: null as File | null,
    });
    const { data, errors } = form;
    const fee = fees.find((item) => item.category === data.category);
    const amount = fee && estimate(fee, rules, data);
    const money = (value: number) =>
        formatMoney(value, data.currency, conference.locale);

    const text = (
        field: 'name' | 'affiliation' | 'country',
        label: string,
        autoComplete: string,
        optional = true,
    ) => (
        <CField
            id={field}
            label={label}
            optionalLabel={optional ? t('submit.optional') : undefined}
            error={errors[field]}
        >
            <input
                id={field}
                className="c-input"
                autoComplete={autoComplete}
                value={data[field]}
                onChange={(event) => form.setData(field, event.target.value)}
                {...describedBy(field, errors[field])}
            />
        </CField>
    );

    const proof = (field: 'student_proof' | 'member_proof', label: string) => (
        <CField
            id={field}
            label={label}
            hint={t('register.proofHint')}
            error={errors[field]}
        >
            <PdfPicker
                id={field}
                file={data[field]}
                accept=".pdf,.jpg,.jpeg,.png"
                placeholder="PDF, JPG, PNG"
                onChange={(file) => form.setData(field, file)}
                chooseLabel={t('register.proofChoose')}
                changeLabel={t('submit.fileChange')}
                invalid={Boolean(errors[field])}
                describedById={
                    errors[field] ? `${field}-error` : `${field}-hint`
                }
            />
        </CField>
    );

    return (
        <form
            noValidate
            className="grid gap-10"
            onSubmit={(event) => {
                event.preventDefault();
                form.post(`${conference.path}/register`, {
                    forceFormData: true,
                    preserveScroll: 'errors',
                });
            }}
        >
            <fieldset className="grid gap-5">
                <legend className="mb-2 font-display text-2xl font-bold">
                    {t('register.participant')}
                </legend>
                {text('name', t('submit.name'), 'name', false)}
                <div className="grid gap-5 sm:grid-cols-2">
                    {text(
                        'affiliation',
                        t('submit.affiliation'),
                        'organization',
                    )}
                    {text('country', t('register.country'), 'country-name')}
                </div>
            </fieldset>

            <fieldset className="grid gap-6">
                <legend className="mb-2 font-display text-2xl font-bold">
                    {t('register.choice')}
                </legend>

                {rules.secondCurrency && (
                    <fieldset className="grid gap-2">
                        <legend className="mb-1.5 font-medium">
                            {t('register.currency')}
                        </legend>
                        <div className="flex flex-wrap gap-2">
                            {[rules.currency, rules.secondCurrency].map(
                                (currency) => (
                                    <Choice
                                        key={currency}
                                        name="currency"
                                        checked={data.currency === currency}
                                        onChange={() =>
                                            form.setData('currency', currency)
                                        }
                                    >
                                        {currency}
                                    </Choice>
                                ),
                            )}
                        </div>
                    </fieldset>
                )}

                <fieldset className="grid gap-2">
                    <legend className="mb-1.5 font-medium">
                        {t('register.category')}
                    </legend>
                    {fees.map((item) => {
                        const price = estimate(item, rules, {
                            ...data,
                            member: false,
                            attendance: 'online',
                        });

                        return (
                            <Choice
                                key={item.id}
                                name="category"
                                checked={data.category === item.category}
                                disabled={price === null}
                                onChange={() =>
                                    form.setData('category', item.category)
                                }
                            >
                                <span className="flex-1">
                                    {t(`fee.${item.category}`)}
                                    {price === null && (
                                        <span className="block text-sm font-normal text-c-muted">
                                            {t('register.unavailable')}
                                        </span>
                                    )}
                                </span>
                                {price && (
                                    <span className="tabular-nums">
                                        {money(price.base)}
                                    </span>
                                )}
                            </Choice>
                        );
                    })}
                    {errors.category && (
                        <p className="text-sm text-c-danger">
                            {errors.category}
                        </p>
                    )}
                </fieldset>

                {data.category === 'student' &&
                    proof('student_proof', t('register.studentProof'))}

                {rules.offersOnline && (
                    <fieldset className="grid gap-2">
                        <legend className="mb-1.5 font-medium">
                            {t('register.attendance')}
                        </legend>
                        <div className="flex flex-wrap gap-2">
                            {(['in_person', 'online'] as const).map(
                                (attendance) => (
                                    <Choice
                                        key={attendance}
                                        name="attendance"
                                        checked={data.attendance === attendance}
                                        onChange={() =>
                                            form.setData(
                                                'attendance',
                                                attendance,
                                            )
                                        }
                                    >
                                        {t(`attendance.${attendance}`)}
                                    </Choice>
                                ),
                            )}
                        </div>
                    </fieldset>
                )}

                {(papers.length > 0 || errors.submission_id) && (
                    <CField
                        id="submission_id"
                        label={t('register.paper')}
                        error={errors.submission_id}
                    >
                        <select
                            id="submission_id"
                            className="c-input"
                            value={data.submission_id}
                            onChange={(event) =>
                                form.setData(
                                    'submission_id',
                                    event.target.value,
                                )
                            }
                            {...describedBy(
                                'submission_id',
                                errors.submission_id,
                            )}
                        >
                            <option value="">{t('register.noPaper')}</option>
                            {papers.map((paper) => (
                                <option key={paper.id} value={paper.id}>
                                    #{paper.number} {paper.title}
                                </option>
                            ))}
                        </select>
                    </CField>
                )}

                {rules.memberOrganisation && rules.memberDiscount && (
                    <label className="flex w-fit cursor-pointer items-start gap-3">
                        <input
                            type="checkbox"
                            className="c-focus mt-1 size-4 accent-c-accent"
                            checked={data.member}
                            onChange={(event) =>
                                form.setData('member', event.target.checked)
                            }
                        />
                        {t('register.member', {
                            organisation: rules.memberOrganisation,
                            percent: rules.memberDiscount,
                        })}
                    </label>
                )}
                {data.member &&
                    proof('member_proof', t('register.memberProof'))}
            </fieldset>

            <section
                aria-labelledby="due"
                aria-live="polite"
                className="grid gap-3 rounded-xl border border-c-line bg-c-surface p-5"
            >
                <h2 id="due" className="font-display text-xl font-bold">
                    {t('register.due')}
                </h2>
                <dl className="grid gap-1">
                    {(
                        [
                            ['register.base', amount?.base],
                            [
                                'register.discount',
                                amount?.discount ? -amount.discount : null,
                            ],
                            ['register.extra', amount?.extra || null],
                        ] as const
                    )
                        .filter(([, value]) => value != null)
                        .map(([label, value]) => (
                            <div
                                key={label}
                                className="flex justify-between gap-4 text-c-muted"
                            >
                                <dt>{t(label)}</dt>
                                <dd className="tabular-nums">
                                    {money(value ?? 0)}
                                </dd>
                            </div>
                        ))}
                    <div className="flex items-baseline justify-between gap-4 border-t border-c-line pt-2">
                        <dt className="font-semibold">{t('register.total')}</dt>
                        <dd className="font-display text-3xl font-bold tabular-nums">
                            {amount ? money(amount.total) : '–'}
                        </dd>
                    </div>
                </dl>
                {showNote && note && (
                    <div className="border-t border-c-line pt-3">
                        <h3 className="font-semibold">
                            {t('register.howToPay')}
                        </h3>
                        <p className="mt-1 whitespace-pre-line text-c-muted">
                            {note}
                        </p>
                    </div>
                )}
            </section>

            <button
                type="submit"
                className="c-button c-focus w-full sm:w-fit"
                disabled={form.processing}
            >
                {t('register.send')}
            </button>
        </form>
    );
}
