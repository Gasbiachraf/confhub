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
        'nav.submit': 'Submit a paper',
        'nav.mySubmissions': 'My papers',
        'submit.title': 'Submit a paper',
        'submit.intro': 'Submissions close on {date}.',
        'submit.closedTitle': 'Submissions are closed',
        'submit.closed':
            'The call for papers closed on {date}. You can still follow the papers you submitted.',
        'submit.paper': 'The paper',
        'submit.topic': 'Topic',
        'submit.topicPlaceholder': 'Choose a topic',
        'submit.paperTitle': 'Title',
        'submit.abstract': 'Abstract',
        'submit.abstractHint': 'Between 100 and 3,000 characters.',
        'submit.keywords': 'Keywords',
        'submit.keywordsHint': 'Separated by commas.',
        'submit.authors': 'Authors',
        'submit.authorsIntro':
            'In the order they appear on the paper. The account submitting the paper receives the emails.',
        'submit.author': 'Author {n}',
        'submit.name': 'Full name',
        'submit.email': 'Email',
        'submit.affiliation': 'Affiliation',
        'submit.addAuthor': 'Add an author',
        'submit.removeAuthor': 'Remove author {n}',
        'submit.moveUp': 'Move author {n} up',
        'submit.moveDown': 'Move author {n} down',
        'submit.file': 'Paper (PDF)',
        'submit.fileHint': 'One PDF file, {size} MB at most.',
        'submit.fileChoose': 'Choose a PDF',
        'submit.fileChange': 'Choose another file',
        'submit.send': 'Submit the paper',
        'submit.errors': 'Some fields need your attention.',
        'submit.optional': '(optional)',
        'submissions.title': 'My papers',
        'submissions.empty':
            'You have not submitted a paper to this conference yet.',
        'submissions.number': 'Paper #{n}',
        'submissions.submittedOn': 'Submitted on {date}',
        'status.submitted': 'Registered',
        'status.under_review': 'In review',
        'status.accepted': 'Accepted',
        'status.rejected': 'Not accepted',
        'status.withdrawn': 'Withdrawn',
        'submission.back': 'All my papers',
        'submission.progress': 'Progress',
        'submission.stepRegistered': 'Registered',
        'submission.stepReview': 'In review',
        'submission.stepDecision': 'Decision',
        'submission.download': 'Download the PDF',
        'submission.details': 'Details',
        'submission.abstract': 'Abstract',
        'submission.waiting':
            'Your paper is registered. The committee will send it to reviewers.',
        'submission.inReview':
            'Your paper is being reviewed. Authors are notified around {date}.',
        'submission.acceptedNote':
            'Congratulations, your paper is accepted. Upload the final version and register for the conference.',
        'submission.rejectedNote':
            'Your paper was not accepted this time. The reviews below may help you improve it.',
        'submission.withdrawnNote': 'You withdrew this paper.',
        'submission.decisionMessage': 'Message from the committee',
        'submission.reviews': 'Reviews',
        'submission.review': 'Review {n}',
        'submission.score': 'Score {n}/5',
        'submission.noReviews':
            'No written review was sent with this decision.',
        'submission.final': 'Final version',
        'submission.finalIntro':
            'Upload the final version of your paper, taking the reviews into account, before {date}.',
        'submission.finalReceived': 'Final version received on {date}.',
        'submission.finalUpload': 'Upload the final version',
        'submission.finalReplace': 'Replace the final version',
        'submission.finalDownload': 'Download the final version',
        'submission.feesLink': 'See the registration fees',
        'submission.withdraw': 'Withdraw the paper',
        'submission.withdrawTitle': 'Withdraw this paper?',
        'submission.withdrawBody':
            'The committee will stop reviewing it. You cannot undo this.',
        'submission.cancel': 'Cancel',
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
        'nav.submit': 'Soumettre un article',
        'nav.mySubmissions': 'Mes articles',
        'submit.title': 'Soumettre un article',
        'submit.intro': 'Les soumissions sont ouvertes jusqu’au {date}.',
        'submit.closedTitle': 'Les soumissions sont closes',
        'submit.closed':
            'L’appel à communications a pris fin le {date}. Vous pouvez toujours suivre les articles soumis.',
        'submit.paper': 'L’article',
        'submit.topic': 'Thème',
        'submit.topicPlaceholder': 'Choisissez un thème',
        'submit.paperTitle': 'Titre',
        'submit.abstract': 'Résumé',
        'submit.abstractHint': 'Entre 100 et 3 000 caractères.',
        'submit.keywords': 'Mots-clés',
        'submit.keywordsHint': 'Séparés par des virgules.',
        'submit.authors': 'Auteurs',
        'submit.authorsIntro':
            'Dans l’ordre de l’article. Le compte qui soumet l’article reçoit les e-mails.',
        'submit.author': 'Auteur {n}',
        'submit.name': 'Nom complet',
        'submit.email': 'E-mail',
        'submit.affiliation': 'Affiliation',
        'submit.addAuthor': 'Ajouter un auteur',
        'submit.removeAuthor': 'Retirer l’auteur {n}',
        'submit.moveUp': 'Monter l’auteur {n}',
        'submit.moveDown': 'Descendre l’auteur {n}',
        'submit.file': 'Article (PDF)',
        'submit.fileHint': 'Un fichier PDF de {size} Mo au plus.',
        'submit.fileChoose': 'Choisir un PDF',
        'submit.fileChange': 'Choisir un autre fichier',
        'submit.send': 'Soumettre l’article',
        'submit.errors': 'Certains champs sont à corriger.',
        'submit.optional': '(facultatif)',
        'submissions.title': 'Mes articles',
        'submissions.empty':
            'Vous n’avez pas encore soumis d’article à cette conférence.',
        'submissions.number': 'Article n° {n}',
        'submissions.submittedOn': 'Soumis le {date}',
        'status.submitted': 'Enregistré',
        'status.under_review': 'En évaluation',
        'status.accepted': 'Accepté',
        'status.rejected': 'Non retenu',
        'status.withdrawn': 'Retiré',
        'submission.back': 'Tous mes articles',
        'submission.progress': 'Avancement',
        'submission.stepRegistered': 'Enregistré',
        'submission.stepReview': 'En évaluation',
        'submission.stepDecision': 'Décision',
        'submission.download': 'Télécharger le PDF',
        'submission.details': 'Détails',
        'submission.abstract': 'Résumé',
        'submission.waiting':
            'Votre article est enregistré. Le comité va le confier à des évaluateurs.',
        'submission.inReview':
            'Votre article est en cours d’évaluation. Les auteurs seront notifiés vers le {date}.',
        'submission.acceptedNote':
            'Félicitations, votre article est accepté. Déposez la version finale et inscrivez-vous à la conférence.',
        'submission.rejectedNote':
            'Votre article n’a pas été retenu cette fois. Les évaluations ci-dessous peuvent vous aider à l’améliorer.',
        'submission.withdrawnNote': 'Vous avez retiré cet article.',
        'submission.decisionMessage': 'Message du comité',
        'submission.reviews': 'Évaluations',
        'submission.review': 'Évaluation {n}',
        'submission.score': 'Note {n}/5',
        'submission.noReviews':
            'Aucune évaluation écrite n’accompagne cette décision.',
        'submission.final': 'Version finale',
        'submission.finalIntro':
            'Déposez la version finale de votre article, corrigée selon les évaluations, avant le {date}.',
        'submission.finalReceived': 'Version finale reçue le {date}.',
        'submission.finalUpload': 'Déposer la version finale',
        'submission.finalReplace': 'Remplacer la version finale',
        'submission.finalDownload': 'Télécharger la version finale',
        'submission.feesLink': 'Voir les frais d’inscription',
        'submission.withdraw': 'Retirer l’article',
        'submission.withdrawTitle': 'Retirer cet article ?',
        'submission.withdrawBody':
            'Le comité cessera de l’évaluer. Cette action est définitive.',
        'submission.cancel': 'Annuler',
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
        'nav.submit': 'تقديم بحث',
        'nav.mySubmissions': 'بحوثي',
        'submit.title': 'تقديم بحث',
        'submit.intro': 'يُغلق باب التقديم في {date}.',
        'submit.closedTitle': 'باب التقديم مغلق',
        'submit.closed':
            'أُغلق باب تقديم البحوث في {date}. يمكنكم متابعة البحوث التي قدمتموها.',
        'submit.paper': 'البحث',
        'submit.topic': 'المحور',
        'submit.topicPlaceholder': 'اختر محورًا',
        'submit.paperTitle': 'العنوان',
        'submit.abstract': 'الملخص',
        'submit.abstractHint': 'بين 100 و3000 حرف.',
        'submit.keywords': 'الكلمات المفتاحية',
        'submit.keywordsHint': 'مفصولة بفواصل.',
        'submit.authors': 'المؤلفون',
        'submit.authorsIntro':
            'بترتيب ظهورهم في البحث. يتلقى الحساب الذي يقدّم البحث الرسائل الإلكترونية.',
        'submit.author': 'المؤلف {n}',
        'submit.name': 'الاسم الكامل',
        'submit.email': 'البريد الإلكتروني',
        'submit.affiliation': 'المؤسسة',
        'submit.addAuthor': 'إضافة مؤلف',
        'submit.removeAuthor': 'حذف المؤلف {n}',
        'submit.moveUp': 'تقديم المؤلف {n}',
        'submit.moveDown': 'تأخير المؤلف {n}',
        'submit.file': 'البحث (PDF)',
        'submit.fileHint': 'ملف PDF واحد لا يتجاوز {size} ميغابايت.',
        'submit.fileChoose': 'اختيار ملف PDF',
        'submit.fileChange': 'اختيار ملف آخر',
        'submit.send': 'تقديم البحث',
        'submit.errors': 'بعض الحقول تحتاج إلى تصحيح.',
        'submit.optional': '(اختياري)',
        'submissions.title': 'بحوثي',
        'submissions.empty': 'لم تقدّموا أي بحث لهذا المؤتمر بعد.',
        'submissions.number': 'البحث رقم {n}',
        'submissions.submittedOn': 'قُدّم في {date}',
        'status.submitted': 'مسجّل',
        'status.under_review': 'قيد التقييم',
        'status.accepted': 'مقبول',
        'status.rejected': 'غير مقبول',
        'status.withdrawn': 'مسحوب',
        'submission.back': 'كل بحوثي',
        'submission.progress': 'مراحل البحث',
        'submission.stepRegistered': 'التسجيل',
        'submission.stepReview': 'التقييم',
        'submission.stepDecision': 'القرار',
        'submission.download': 'تنزيل ملف PDF',
        'submission.details': 'التفاصيل',
        'submission.abstract': 'الملخص',
        'submission.waiting': 'تم تسجيل بحثكم، وستحيله اللجنة إلى المقيّمين.',
        'submission.inReview':
            'بحثكم قيد التقييم. سيتم إشعار المؤلفين في حدود {date}.',
        'submission.acceptedNote':
            'تهانينا، تم قبول بحثكم. أودعوا النسخة النهائية وسجّلوا في المؤتمر.',
        'submission.rejectedNote':
            'لم يُقبل بحثكم هذه المرة. قد تساعدكم التقييمات أدناه على تحسينه.',
        'submission.withdrawnNote': 'لقد سحبتم هذا البحث.',
        'submission.decisionMessage': 'رسالة اللجنة',
        'submission.reviews': 'التقييمات',
        'submission.review': 'التقييم {n}',
        'submission.score': 'النقطة {n}/5',
        'submission.noReviews': 'لا يرافق هذا القرار أي تقييم مكتوب.',
        'submission.final': 'النسخة النهائية',
        'submission.finalIntro':
            'أودعوا النسخة النهائية لبحثكم، مع مراعاة التقييمات، قبل {date}.',
        'submission.finalReceived': 'استُلمت النسخة النهائية في {date}.',
        'submission.finalUpload': 'إيداع النسخة النهائية',
        'submission.finalReplace': 'استبدال النسخة النهائية',
        'submission.finalDownload': 'تنزيل النسخة النهائية',
        'submission.feesLink': 'الاطلاع على رسوم التسجيل',
        'submission.withdraw': 'سحب البحث',
        'submission.withdrawTitle': 'سحب هذا البحث؟',
        'submission.withdrawBody':
            'ستتوقف اللجنة عن تقييمه. لا يمكن التراجع عن ذلك.',
        'submission.cancel': 'إلغاء',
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
