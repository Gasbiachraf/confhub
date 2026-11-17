import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { orderedLocales } from '@/lib/admin';
import { localeNames } from '@/lib/conference';
import { cn } from '@/lib/utils';
import type { FormErrors, Translations } from '@/types/admin';
import type { Locale } from '@/types/conference';

/**
 * One text in every language the conference offers. The main language comes
 * first and is the only one that can be required; the others fall back to
 * it on the public site when left empty.
 *
 * "inline" puts short fields side by side on wide screens.
 */
export default function TranslatableField({
    id,
    label,
    value,
    onChange,
    locales,
    mainLocale,
    errors,
    errorKey,
    required = false,
    multiline = false,
    inline = false,
    hint,
    placeholder,
}: {
    id: string;
    label: string;
    value: Translations;
    onChange: (value: Translations) => void;
    locales: Locale[];
    mainLocale: Locale;
    errors: FormErrors;
    errorKey: string;
    required?: boolean;
    multiline?: boolean;
    inline?: boolean;
    hint?: string;
    placeholder?: string;
}) {
    const ordered = orderedLocales(locales, mainLocale);
    const showLanguages = ordered.length > 1;

    return (
        <fieldset className="@container grid content-start gap-1.5">
            <legend className="mb-1.5 text-sm leading-none font-medium">
                {label}
                {!required && (
                    <span className="font-normal text-muted-foreground">
                        {' '}
                        (facultatif)
                    </span>
                )}
            </legend>

            {hint && <p className="text-sm text-muted-foreground">{hint}</p>}

            <div
                className={cn(
                    'grid gap-2',
                    // Container widths, not the viewport: the editor column is narrow.
                    inline && ordered.length > 1 && '@xl:grid-cols-2',
                    inline && ordered.length > 2 && '@3xl:grid-cols-3',
                )}
            >
                {ordered.map((locale) => {
                    const fieldId = `${id}-${locale}`;
                    const error = errors[`${errorKey}.${locale}`];
                    const isMain = locale === mainLocale;
                    const props = {
                        id: fieldId,
                        lang: locale,
                        dir: locale === 'ar' ? 'rtl' : 'ltr',
                        value: value[locale] ?? '',
                        placeholder:
                            isMain || !value[mainLocale]
                                ? placeholder
                                : value[mainLocale],
                        required: required && isMain,
                        'aria-invalid': error ? true : undefined,
                        'aria-label': showLanguages
                            ? `${label}, ${localeNames[locale]}`
                            : label,
                        onChange: (
                            event: React.ChangeEvent<
                                HTMLInputElement | HTMLTextAreaElement
                            >,
                        ) =>
                            onChange({
                                ...value,
                                [locale]: event.target.value,
                            }),
                    };

                    return (
                        <div key={locale} className="grid gap-1">
                            {showLanguages && (
                                <label
                                    htmlFor={fieldId}
                                    className="text-xs text-muted-foreground"
                                >
                                    {localeNames[locale]}
                                    {isMain && showLanguages && ' (principale)'}
                                </label>
                            )}
                            {multiline ? (
                                <Textarea rows={4} {...props} />
                            ) : (
                                <Input {...props} />
                            )}
                            <InputError message={error} />
                        </div>
                    );
                })}
            </div>

            <InputError message={errors[errorKey]} />
        </fieldset>
    );
}
