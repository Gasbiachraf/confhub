import { usePage } from '@inertiajs/react';
import type { ConferenceSummary, Locale } from '@/types/conference';

/**
 * Interface labels of the public conference site. Conference content
 * (names, descriptions) is translated on the server; this is only the chrome.
 */
const messages = {
    en: {
        'nav.home': 'Overview',
        'nav.programme': 'Programme',
        'nav.fees': 'Fees',
        'nav.committees': 'Committees',
        'nav.city': 'The city',
        'nav.menu': 'Menu',
        'nav.skip': 'Skip to content',
        'nav.language': 'Language',
        'draft.banner':
            'This site is a draft. Only members of your establishment can see it.',
        'home.about': 'About the conference',
        'home.dates': 'Key dates',
        'home.topics': 'Topics',
        'home.topicsIntro': 'Papers are submitted under one of these topics.',
        'home.fees': 'Registration fees',
        'home.feesLink': 'See what each fee covers',
        'home.programmeLink': 'See the programme',
        'home.nextStep': 'Next deadline',
        'home.allPassed': 'The conference has taken place.',
        'date.submission': 'Paper submission deadline',
        'date.notification': 'Notification to authors',
        'date.finalVersion': 'Final version deadline',
        'date.event': 'Conference opens',
        'date.past': 'Passed',
        'date.today': 'Today',
        'date.inDays': 'In {n} days',
        'date.tomorrow': 'Tomorrow',
        'programme.title': 'Programme',
        'programme.empty':
            'The programme will be published here once it is final.',
        'programme.days': 'Days',
        'session.ceremony': 'Event',
        'session.keynote': 'Keynote',
        'session.session': 'Session',
        'session.workshop': 'Workshop',
        'session.break': 'Break',
        'fees.title': 'Registration fees',
        'fees.intro':
            'Fees are paid once a paper is accepted, with the final version.',
        'fees.empty': 'Fees have not been announced yet.',
        'fee.student': 'Student',
        'fee.researcher': 'Researcher',
        'fee.industrial': 'Industry',
        'committees.title': 'Committees',
        'committees.empty': 'The committees have not been announced yet.',
        'committee.organisation': 'Organising committee',
        'committee.scientific': 'Scientific committee',
        'committee.programme': 'Programme committee',
        'city.title': 'The host city',
        'city.venue': 'Venue',
        'city.monuments': 'Worth seeing',
        'footer.organisedBy': 'Organised by',
        'footer.contact': 'Contact',
    },
    fr: {
        'nav.home': 'Présentation',
        'nav.programme': 'Programme',
        'nav.fees': 'Frais',
        'nav.committees': 'Comités',
        'nav.city': 'La ville',
        'nav.menu': 'Menu',
        'nav.skip': 'Aller au contenu',
        'nav.language': 'Langue',
        'draft.banner':
            'Ce site est un brouillon. Seuls les membres de votre établissement peuvent le voir.',
        'home.about': 'À propos de la conférence',
        'home.dates': 'Dates clés',
        'home.topics': 'Thèmes',
        'home.topicsIntro': 'Chaque article est soumis dans un de ces thèmes.',
        'home.fees': "Frais d'inscription",
        'home.feesLink': 'Voir ce que couvre chaque tarif',
        'home.programmeLink': 'Voir le programme',
        'home.nextStep': 'Prochaine échéance',
        'home.allPassed': 'La conférence a eu lieu.',
        'date.submission': 'Date limite de soumission',
        'date.notification': 'Notification aux auteurs',
        'date.finalVersion': 'Dépôt de la version finale',
        'date.event': 'Ouverture de la conférence',
        'date.past': 'Passée',
        'date.today': "Aujourd'hui",
        'date.inDays': 'Dans {n} jours',
        'date.tomorrow': 'Demain',
        'programme.title': 'Programme',
        'programme.empty':
            'Le programme sera publié ici dès qu’il sera définitif.',
        'programme.days': 'Journées',
        'session.ceremony': 'Événement',
        'session.keynote': 'Conférence plénière',
        'session.session': 'Session',
        'session.workshop': 'Atelier',
        'session.break': 'Pause',
        'fees.title': "Frais d'inscription",
        'fees.intro':
            'Les frais sont réglés une fois l’article accepté, avec la version finale.',
        'fees.empty': 'Les frais ne sont pas encore annoncés.',
        'fee.student': 'Étudiant',
        'fee.researcher': 'Chercheur',
        'fee.industrial': 'Industriel',
        'committees.title': 'Comités',
        'committees.empty': 'Les comités ne sont pas encore annoncés.',
        'committee.organisation': "Comité d'organisation",
        'committee.scientific': 'Comité scientifique',
        'committee.programme': 'Comité de programme',
        'city.title': "La ville d'accueil",
        'city.venue': 'Lieu',
        'city.monuments': 'À voir',
        'footer.organisedBy': 'Organisée par',
        'footer.contact': 'Contact',
    },
    ar: {
        'nav.home': 'تقديم',
        'nav.programme': 'البرنامج',
        'nav.fees': 'الرسوم',
        'nav.committees': 'اللجان',
        'nav.city': 'المدينة',
        'nav.menu': 'القائمة',
        'nav.skip': 'انتقل إلى المحتوى',
        'nav.language': 'اللغة',
        'draft.banner': 'هذا الموقع مسودة. لا يراه سوى أعضاء مؤسستكم.',
        'home.about': 'عن المؤتمر',
        'home.dates': 'التواريخ المهمة',
        'home.topics': 'المحاور',
        'home.topicsIntro': 'يُقدَّم كل بحث ضمن أحد هذه المحاور.',
        'home.fees': 'رسوم التسجيل',
        'home.feesLink': 'ما الذي تشمله كل رسوم',
        'home.programmeLink': 'عرض البرنامج',
        'home.nextStep': 'الموعد القادم',
        'home.allPassed': 'انعقد المؤتمر.',
        'date.submission': 'آخر أجل لتقديم البحوث',
        'date.notification': 'إشعار المؤلفين',
        'date.finalVersion': 'آخر أجل لإيداع النسخة النهائية',
        'date.event': 'افتتاح المؤتمر',
        'date.past': 'انقضى',
        'date.today': 'اليوم',
        'date.inDays': 'بعد {n} يومًا',
        'date.tomorrow': 'غدًا',
        'programme.title': 'البرنامج',
        'programme.empty': 'سيُنشر البرنامج هنا فور اعتماده.',
        'programme.days': 'الأيام',
        'session.ceremony': 'فعالية',
        'session.keynote': 'محاضرة رئيسية',
        'session.session': 'جلسة',
        'session.workshop': 'ورشة',
        'session.break': 'استراحة',
        'fees.title': 'رسوم التسجيل',
        'fees.intro': 'تُدفع الرسوم بعد قبول البحث، مع النسخة النهائية.',
        'fees.empty': 'لم يُعلن عن الرسوم بعد.',
        'fee.student': 'طالب',
        'fee.researcher': 'باحث',
        'fee.industrial': 'قطاع صناعي',
        'committees.title': 'اللجان',
        'committees.empty': 'لم يُعلن عن اللجان بعد.',
        'committee.organisation': 'اللجنة المنظمة',
        'committee.scientific': 'اللجنة العلمية',
        'committee.programme': 'لجنة البرنامج',
        'city.title': 'المدينة المستضيفة',
        'city.venue': 'المكان',
        'city.monuments': 'معالم تستحق الزيارة',
        'footer.organisedBy': 'من تنظيم',
        'footer.contact': 'اتصال',
    },
} satisfies Record<Locale, Record<string, string>>;

export type MessageKey = keyof (typeof messages)['en'];

export const localeNames: Record<Locale, string> = {
    fr: 'Français',
    en: 'English',
    ar: 'العربية',
};

export function useConference(): ConferenceSummary {
    return usePage().props.conference as ConferenceSummary;
}

export function useT() {
    const { locale } = useConference();

    return (key: MessageKey, values?: Record<string, string | number>) => {
        let text: string = messages[locale][key] ?? messages.en[key];

        for (const [name, value] of Object.entries(values ?? {})) {
            text = text.replace(`{${name}}`, String(value));
        }

        return text;
    };
}

/** Dates arrive as "YYYY-MM-DD"; they are calendar days, not instants. */
function toDate(day: string): Date {
    return new Date(`${day}T00:00:00Z`);
}

export function formatDay(
    day: string,
    locale: Locale,
    options: Intl.DateTimeFormatOptions = {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    },
): string {
    return new Intl.DateTimeFormat(locale, {
        ...options,
        timeZone: 'UTC',
    }).format(toDate(day));
}

export function formatDayRange(
    from: string,
    to: string,
    locale: Locale,
): string {
    return new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).formatRange(toDate(from), toDate(to));
}

export function formatMoney(
    amount: number,
    currency: string,
    locale: Locale,
): string {
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
    }).format(amount);
}

/** Whole days from today until the given day; negative once it has passed. */
export function daysUntil(day: string): number {
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

    return Math.round((toDate(day).getTime() - today) / 86_400_000);
}

/** Black or white, whichever reads better on the given hex colour. */
export function readableOn(hex: string): string {
    const value = parseInt(hex.replace('#', ''), 16);
    const channels = [value >> 16, (value >> 8) & 255, value & 255].map(
        (channel) => {
            const c = channel / 255;

            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        },
    );
    const luminance =
        0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];

    return luminance > 0.4 ? '#13222B' : '#FFFFFF';
}
