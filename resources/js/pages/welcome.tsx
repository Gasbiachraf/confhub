import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BellRing,
    Building2,
    Check,
    EyeOff,
    FileText,
    Globe2,
    Languages,
    Mail,
    PenLine,
    Smartphone,
    Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import Zellige from '@/components/conference/zellige';
import ConferenceCard from '@/components/platform/conference-card';
import { photos } from '@/components/platform/photos';
import type { Photo } from '@/components/platform/photos';
import PlatformLayout from '@/layouts/platform-layout';
import { cn } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';
import { index as conferencesIndex } from '@/routes/conferences';
import { index as reviewsIndex } from '@/routes/reviews';
import type { ConferenceSummary } from '@/types/conference';

/** The four people who land here, each sent to the part written for them. */
const audiences: {
    title: string;
    text: string;
    href: string;
    action: string;
    photo: Photo;
    icon: typeof Building2;
}[] = [
    {
        title: 'Un établissement',
        text: "Créez le site de votre conférence et pilotez l'appel à communications.",
        href: '#organisateurs',
        action: 'Comment ça marche',
        photo: photos.organisers,
        icon: Building2,
    },
    {
        title: 'Un auteur',
        text: 'Trouvez un appel ouvert, soumettez votre article et suivez son évaluation.',
        href: '#auteurs',
        action: 'Soumettre un article',
        photo: photos.authors,
        icon: PenLine,
    },
    {
        title: 'Un relecteur',
        text: 'Évaluez les articles qui vous sont confiés, depuis un seul espace.',
        href: '#relecteurs',
        action: 'Votre espace relecteur',
        photo: photos.reviewers,
        icon: FileText,
    },
    {
        title: 'Un participant',
        text: "Consultez le programme, les frais et la ville d'accueil, même sur mobile.",
        href: '#participants',
        action: 'Préparer ma venue',
        photo: photos.participants,
        icon: Users,
    },
];

const painPoints: { before: string; after: string }[] = [
    {
        before: 'Un site refait à la main pour chaque édition.',
        after: 'Un site prêt en quelques minutes, à partir de vos informations.',
    },
    {
        before: 'Des PDF éparpillés dans les boîtes mail.',
        after: 'Chaque article arrive au même endroit, avec un numéro et un statut.',
    },
    {
        before: 'Des évaluations suivies dans un tableur.',
        after: 'Les relecteurs rendent leur avis en ligne ; vous voyez qui est en retard.',
    },
    {
        before: 'Des décisions et des relances envoyées une à une.',
        after: 'Auteurs et relecteurs sont prévenus automatiquement, dans leur langue.',
    },
];

const organiserSteps: { title: string; text: string }[] = [
    {
        title: "Créez l'espace de votre établissement",
        text: 'Un compte suffit pour commencer. Votre université, école ou laboratoire a son propre espace.',
    },
    {
        title: 'Renseignez votre conférence',
        text: 'Dates clés, thèmes, frais par catégorie, comités, programme, ville et monuments. Une liste vous indique ce qui manque avant publication.',
    },
    {
        title: 'Publiez le site',
        text: 'Votre conférence a sa propre adresse, lisible sur mobile, en français, en anglais ou en arabe.',
    },
    {
        title: "Gérez l'appel à communications",
        text: 'Invitez votre comité de lecture, assignez des relecteurs à chaque article avec une échéance, puis prenez la décision finale.',
    },
];

const cycle: { label: string; text: string; tone: string }[] = [
    {
        label: 'Enregistré',
        text: "L'auteur dépose son article en PDF et reçoit un accusé de réception.",
        tone: 'bg-slate-500',
    },
    {
        label: 'En évaluation',
        text: 'Les relecteurs assignés notent et commentent avant leur échéance.',
        tone: 'bg-sky-600',
    },
    {
        label: 'Accepté ou refusé',
        text: "L'organisateur décide ; l'auteur est prévenu et lit les avis des relecteurs.",
        tone: 'bg-emerald-600',
    },
    {
        label: 'Version finale',
        text: "S'il est accepté, l'auteur dépose la version définitive de son article.",
        tone: 'bg-[#E9AB2E]',
    },
];

const faq: { question: string; answer: string }[] = [
    {
        question: 'Combien de temps faut-il pour mettre un site en ligne ?',
        answer: 'Quelques minutes pour la première version : sigle, nom, adresse et dates. Vous complétez ensuite chaque section à votre rythme et publiez dès que les éléments requis sont remplis (au moins un thème et un tarif).',
    },
    {
        question: 'Qui peut lire les articles soumis ?',
        answer: "Seuls l'auteur, les organisateurs de l'établissement et les relecteurs assignés à l'article. Les fichiers ne sont jamais publics, même pour une conférence publiée.",
    },
    {
        question: 'Quelle différence entre simple et double aveugle ?',
        answer: 'Dans les deux cas, les auteurs ne savent pas qui les a évalués. En double aveugle, les relecteurs ne voient pas non plus le nom des auteurs. Vous choisissez le mode pour chaque conférence.',
    },
    {
        question: 'Dans quelles langues fonctionne la plateforme ?',
        answer: "Les sites des conférences existent en français, en anglais et en arabe, avec une mise en page de droite à gauche pour l'arabe. Les e-mails aux auteurs partent dans la langue de leur soumission. L'espace des organisateurs est en français.",
    },
    {
        question: 'Faut-il un compte ?',
        answer: "Non pour consulter le site d'une conférence. Oui pour soumettre un article, évaluer ou organiser : la création du compte est gratuite.",
    },
    {
        question: "Peut-on payer les frais d'inscription en ligne ?",
        answer: "Pas encore. Les frais sont affichés par catégorie (étudiant, chercheur, industriel) sur le site de chaque conférence. L'inscription des participants et le paiement en ligne font partie des prochaines étapes.",
    },
];

export default function Welcome({
    upcoming,
}: {
    upcoming: ConferenceSummary[];
}) {
    const { auth } = usePage().props;
    const startHref = auth.user ? dashboard() : register();

    return (
        <PlatformLayout transparentHeader>
            <Head title="Le site de votre conférence et son appel à communications">
                <meta
                    name="description"
                    content="Les établissements publient le site de leur conférence scientifique en quelques minutes et gèrent soumissions, évaluations et décisions au même endroit."
                />
            </Head>

            {/* Hero */}
            <section className="relative isolate overflow-hidden bg-[#0B2530] text-white">
                <img
                    src={photos.hero.src}
                    width={photos.hero.width}
                    height={photos.hero.height}
                    alt=""
                    fetchPriority="high"
                    className="absolute inset-0 -z-10 size-full object-cover"
                />
                <div
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0B2530] via-[#0B2530]/85 to-[#0B2530]/40 rtl:bg-gradient-to-l"
                />
                <div className="mx-auto max-w-6xl px-4 pt-32 pb-20 sm:px-6 sm:pt-40 sm:pb-28">
                    <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-sm backdrop-blur">
                        <span
                            aria-hidden="true"
                            className="size-1.5 rounded-full bg-[#E9AB2E]"
                        />
                        Conférences scientifiques, conçu au Maroc
                    </p>
                    <h1 className="mt-6 max-w-[20ch] font-display text-4xl leading-[1.08] font-bold tracking-tight sm:text-6xl">
                        Du site de la conférence à la décision finale, tout se
                        passe ici.
                    </h1>
                    <p className="mt-6 max-w-[60ch] text-lg text-white/85 sm:text-xl">
                        Les établissements publient le site de leur conférence
                        en quelques minutes et gèrent l'appel à communications :
                        soumissions, comité de lecture, évaluations et
                        décisions. Auteurs, relecteurs et participants
                        retrouvent tout au même endroit.
                    </p>
                    <div className="mt-9 flex flex-wrap gap-3">
                        <Link
                            href={startHref}
                            className="c-focus-on-accent inline-flex min-h-12 items-center gap-2 rounded-full bg-[#E9AB2E] px-6 font-semibold text-[#13222B] hover:brightness-105"
                        >
                            Créer ma conférence
                            <ArrowRight
                                className="size-4 rtl:rotate-180"
                                aria-hidden="true"
                            />
                        </Link>
                        <Link
                            href={conferencesIndex()}
                            className="c-focus-on-accent inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 font-semibold text-white hover:bg-white/10"
                        >
                            Trouver une conférence
                        </Link>
                    </div>
                    <ul className="mt-12 grid max-w-3xl gap-3 text-sm text-white/85 sm:grid-cols-3">
                        <HeroFact icon={Languages}>
                            Français, anglais et arabe
                        </HeroFact>
                        <HeroFact icon={EyeOff}>
                            Évaluation en simple ou double aveugle
                        </HeroFact>
                        <HeroFact icon={Smartphone}>
                            Sites lisibles sur mobile
                        </HeroFact>
                    </ul>
                </div>
            </section>

            {/* Who are you? */}
            <section
                id="profils"
                aria-labelledby="profils-title"
                className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6"
            >
                <SectionIntro
                    eyebrow="Pour qui ?"
                    titleId="profils-title"
                    title="Une plateforme, quatre façons de l'utiliser"
                    text="Chacun voit ce qui le concerne : l'établissement organise, l'auteur soumet, le relecteur évalue, le participant prépare sa venue."
                />
                <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {audiences.map((audience) => (
                        <li key={audience.title}>
                            <a
                                href={audience.href}
                                className="c-focus group flex h-full flex-col overflow-hidden rounded-2xl border border-c-line bg-c-surface transition-shadow hover:shadow-lg"
                            >
                                <div className="aspect-[16/9] overflow-hidden sm:aspect-[4/3]">
                                    <img
                                        src={audience.photo.src}
                                        width={audience.photo.width}
                                        height={audience.photo.height}
                                        alt=""
                                        loading="lazy"
                                        className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
                                    />
                                </div>
                                <div className="flex flex-1 flex-col gap-2 p-5">
                                    <p className="flex items-center gap-2 text-sm font-medium text-c-accent-text">
                                        <audience.icon
                                            className="size-4"
                                            aria-hidden="true"
                                        />
                                        Vous êtes
                                    </p>
                                    <h3 className="font-display text-xl font-bold">
                                        {audience.title}
                                    </h3>
                                    <p className="text-c-muted">
                                        {audience.text}
                                    </p>
                                    <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-c-accent-text">
                                        {audience.action}
                                        <ArrowRight
                                            className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180"
                                            aria-hidden="true"
                                        />
                                    </span>
                                </div>
                            </a>
                        </li>
                    ))}
                </ul>
            </section>

            {/* Before / after */}
            <section
                aria-labelledby="pourquoi-title"
                className="border-y border-c-line bg-c-surface"
            >
                <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
                    <SectionIntro
                        eyebrow="Pourquoi"
                        titleId="pourquoi-title"
                        title="Moins de tableurs et d'e-mails, plus de temps pour la science"
                        text="Organiser une conférence, c'est souvent jongler entre un site fait à la main, une boîte mail et un tableur. Tout ceci tient désormais en un seul outil."
                    />
                    <ul className="mt-12 grid gap-4 md:grid-cols-2">
                        {painPoints.map((point) => (
                            <li
                                key={point.before}
                                className="rounded-2xl border border-c-line bg-c-paper p-6"
                            >
                                <p className="text-sm text-c-muted line-through decoration-c-muted/50">
                                    {point.before}
                                </p>
                                <p className="mt-3 flex gap-3 font-medium">
                                    <Check
                                        className="mt-0.5 size-5 shrink-0 text-emerald-600"
                                        aria-hidden="true"
                                    />
                                    {point.after}
                                </p>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* Organisers */}
            <section
                id="organisateurs"
                aria-labelledby="organisateurs-title"
                className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2"
            >
                <FramedPhoto
                    photo={photos.organisers}
                    badge="Pour les établissements"
                />
                <div>
                    <SectionIntro
                        eyebrow="Établissements"
                        titleId="organisateurs-title"
                        title="Votre conférence en ligne, en quatre étapes"
                    />
                    <ol className="mt-8 grid gap-6">
                        {organiserSteps.map((step, index) => (
                            <li key={step.title} className="flex gap-4">
                                <span
                                    aria-hidden="true"
                                    className="grid size-10 shrink-0 place-items-center rounded-full bg-c-accent font-display font-bold text-c-on-accent"
                                >
                                    {index + 1}
                                </span>
                                <div>
                                    <h3 className="font-display text-lg font-bold">
                                        {step.title}
                                    </h3>
                                    <p className="mt-1 text-c-muted">
                                        {step.text}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ol>
                    <Link
                        href={startHref}
                        className="c-button c-focus mt-8 min-h-12 px-6"
                    >
                        Créer ma conférence
                        <ArrowRight
                            className="size-4 rtl:rotate-180"
                            aria-hidden="true"
                        />
                    </Link>
                </div>
            </section>

            {/* Paper journey */}
            <section
                aria-labelledby="cycle-title"
                className="relative overflow-hidden bg-[#0F5B6E] text-white"
            >
                <Zellige className="pointer-events-none absolute inset-0 size-full text-white opacity-[0.07]" />
                <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
                    <p className="text-sm font-semibold tracking-wide text-[#E9AB2E] uppercase">
                        Le parcours d'un article
                    </p>
                    <h2
                        id="cycle-title"
                        className="mt-3 max-w-[24ch] font-display text-3xl font-bold tracking-tight sm:text-4xl"
                    >
                        Chacun sait où en est chaque article
                    </h2>
                    <ol className="mt-12 grid gap-6 md:grid-cols-4">
                        {cycle.map((stage, index) => (
                            <li
                                key={stage.label}
                                className="relative rounded-2xl bg-white/[0.08] p-6 ring-1 ring-white/15"
                            >
                                <p className="flex items-center gap-2 text-sm text-white/70">
                                    <span className="font-display font-bold text-white">
                                        {index + 1}
                                    </span>
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            'size-2 rounded-full',
                                            stage.tone,
                                        )}
                                    />
                                </p>
                                <h3 className="mt-3 font-display text-xl font-bold">
                                    {stage.label}
                                </h3>
                                <p className="mt-2 text-white/80">
                                    {stage.text}
                                </p>
                            </li>
                        ))}
                    </ol>
                    <p className="mt-8 flex max-w-[70ch] items-start gap-3 text-white/80">
                        <BellRing
                            className="mt-0.5 size-5 shrink-0 text-[#E9AB2E]"
                            aria-hidden="true"
                        />
                        Un e-mail part à chaque étape importante : accusé de
                        réception, demande d'évaluation, décision. Personne n'a
                        besoin de relancer à la main.
                    </p>
                </div>
            </section>

            {/* Authors */}
            <RoleSection
                id="auteurs"
                eyebrow="Auteurs"
                title="Soumettez votre article et suivez-le jusqu'à la décision"
                photo={photos.authors}
                points={[
                    'Trouvez un appel ouvert et choisissez le thème de votre article.',
                    'Déposez votre article en PDF, avec la liste de vos co-auteurs.',
                    'Suivez son statut à tout moment depuis votre espace.',
                    'Recevez la décision accompagnée des avis des relecteurs.',
                    'Déposez la version finale une fois votre article accepté.',
                ]}
                action={
                    <Link
                        href={conferencesIndex()}
                        className="c-button c-focus min-h-12 px-6"
                    >
                        Trouver un appel ouvert
                        <ArrowRight
                            className="size-4 rtl:rotate-180"
                            aria-hidden="true"
                        />
                    </Link>
                }
            />

            {/* Reviewers */}
            <RoleSection
                id="relecteurs"
                eyebrow="Relecteurs"
                title="Tous vos articles à évaluer, au même endroit"
                photo={photos.reviewers}
                reversed
                tinted
                points={[
                    'Rejoignez un comité de lecture sur invitation, par e-mail.',
                    'Retrouvez les articles qui vous sont assignés et leurs échéances.',
                    'Donnez une note de 1 à 5, une recommandation et un avis argumenté.',
                    'Ajoutez des remarques que seuls les organisateurs verront.',
                    'En double aveugle, le nom des auteurs reste masqué.',
                ]}
                action={
                    <Link
                        href={auth.user ? reviewsIndex() : login()}
                        className="c-button-quiet c-focus min-h-12 px-6"
                    >
                        {auth.user
                            ? 'Mes évaluations'
                            : 'Se connecter pour évaluer'}
                    </Link>
                }
            />

            {/* Participants */}
            <RoleSection
                id="participants"
                eyebrow="Participants"
                title="Tout pour préparer votre venue, même depuis votre téléphone"
                photo={photos.participants}
                portrait
                points={[
                    'Le programme jour par jour, avec les salles et les intervenants.',
                    'Les frais par catégorie : étudiant, chercheur, industriel.',
                    "Les comités d'organisation, scientifique et de programme.",
                    "La ville d'accueil et ses monuments à visiter.",
                    'Le site en français, en anglais ou en arabe.',
                ]}
                action={
                    <Link
                        href={conferencesIndex()}
                        className="c-button c-focus min-h-12 px-6"
                    >
                        Voir les conférences
                        <ArrowRight
                            className="size-4 rtl:rotate-180"
                            aria-hidden="true"
                        />
                    </Link>
                }
            />

            {/* The host city */}
            <section
                aria-labelledby="ville-title"
                className="border-y border-c-line bg-c-surface"
            >
                <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
                    <div>
                        <SectionIntro
                            eyebrow="Ville d'accueil"
                            titleId="ville-title"
                            title="Donnez envie de venir dans votre ville"
                            text="Chaque site comporte une page dédiée à la ville d'accueil : une présentation, les monuments à visiter et leurs photos. Fès, Rabat, Marrakech ou Agadir : votre ville fait partie de la conférence."
                        />
                        <ul className="mt-8 grid gap-3">
                            <Point icon={Globe2}>
                                Textes en français, anglais et arabe
                            </Point>
                            <Point icon={Mail}>
                                Contact de l'organisation affiché sur chaque
                                page
                            </Point>
                        </ul>
                    </div>
                    <div className="grid grid-cols-[1fr_1.4fr] gap-4">
                        <img
                            src={photos.fesMadrasa.src}
                            width={photos.fesMadrasa.width}
                            height={photos.fesMadrasa.height}
                            alt="Cour de la médersa Al-Attarine à Fès, zellige et bois sculpté"
                            loading="lazy"
                            className="aspect-[2/3] size-full rounded-2xl object-cover"
                        />
                        <div className="grid content-end gap-4">
                            <img
                                src={photos.fesMedina.src}
                                width={photos.fesMedina.width}
                                height={photos.fesMedina.height}
                                alt="Vue de la médina de Fès et de ses toits verts"
                                loading="lazy"
                                className="aspect-[4/3] size-full rounded-2xl object-cover"
                            />
                            <div className="relative overflow-hidden rounded-2xl bg-[#0F5B6E] p-6 text-white">
                                <Zellige className="pointer-events-none absolute inset-0 size-full opacity-10" />
                                <p className="relative font-display text-lg font-bold">
                                    Pensé pour le Maroc
                                </p>
                                <p className="relative mt-1 text-sm text-white/80">
                                    Prix en dirhams, arabe de droite à gauche,
                                    motifs de zellige.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Upcoming conferences */}
            <section
                aria-labelledby="agenda-title"
                className="mx-auto max-w-6xl px-4 py-20 sm:px-6"
            >
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <SectionIntro
                        eyebrow="Agenda"
                        titleId="agenda-title"
                        title="Conférences à venir"
                    />
                    <Link
                        href={conferencesIndex()}
                        className="c-focus c-link rounded-sm font-semibold"
                    >
                        Toutes les conférences
                    </Link>
                </div>
                {upcoming.length === 0 ? (
                    <p className="mt-8 rounded-2xl border border-dashed border-c-line p-8 text-center text-c-muted">
                        Aucune conférence à venir n'est publiée pour le moment.
                        Soyez la première à mettre la vôtre en ligne.
                    </p>
                ) : (
                    <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {upcoming.map((conference) => (
                            <li key={conference.path}>
                                <ConferenceCard conference={conference} />
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {/* FAQ */}
            <section
                id="faq"
                aria-labelledby="faq-title"
                className="scroll-mt-20 border-t border-c-line bg-c-surface"
            >
                <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_2fr]">
                    <SectionIntro
                        eyebrow="Questions"
                        titleId="faq-title"
                        title="Questions fréquentes"
                        text="Une autre question ? Écrivez à l'organisation de la conférence depuis son site."
                    />
                    <div className="divide-y divide-c-line border-y border-c-line">
                        {faq.map((item) => (
                            <details key={item.question} className="group">
                                <summary className="c-focus flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-5 font-display text-lg font-semibold [&::-webkit-details-marker]:hidden">
                                    {item.question}
                                    <span
                                        aria-hidden="true"
                                        className="grid size-8 shrink-0 place-items-center rounded-full border border-c-line text-xl leading-none transition-transform group-open:rotate-45"
                                    >
                                        +
                                    </span>
                                </summary>
                                <p className="max-w-[65ch] pb-5 text-c-muted">
                                    {item.answer}
                                </p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            {/* Final call to action */}
            <section className="px-4 py-16 sm:px-6">
                <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[#0F5B6E] px-6 py-14 text-white sm:px-12">
                    <Zellige className="pointer-events-none absolute inset-y-0 end-0 hidden h-full w-1/2 text-white opacity-10 md:block" />
                    <div className="relative max-w-2xl">
                        <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                            Votre prochaine conférence mérite mieux qu'un
                            tableur.
                        </h2>
                        <p className="mt-4 text-lg text-white/85">
                            Créez votre compte, renseignez vos dates et publiez
                            le site quand vous êtes prêts. Les soumissions
                            arrivent ensuite d'elles-mêmes.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link
                                href={startHref}
                                className="c-focus-on-accent inline-flex min-h-12 items-center gap-2 rounded-full bg-[#E9AB2E] px-6 font-semibold text-[#13222B] hover:brightness-105"
                            >
                                Créer ma conférence
                                <ArrowRight
                                    className="size-4 rtl:rotate-180"
                                    aria-hidden="true"
                                />
                            </Link>
                            <Link
                                href={conferencesIndex()}
                                className="c-focus-on-accent inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 font-semibold hover:bg-white/10"
                            >
                                Voir les conférences
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </PlatformLayout>
    );
}

function HeroFact({
    icon: Icon,
    children,
}: {
    icon: typeof Check;
    children: ReactNode;
}) {
    return (
        <li className="flex items-center gap-2">
            <Icon
                className="size-4 shrink-0 text-[#E9AB2E]"
                aria-hidden="true"
            />
            {children}
        </li>
    );
}

function SectionIntro({
    eyebrow,
    title,
    titleId,
    text,
}: {
    eyebrow: string;
    title: string;
    titleId: string;
    text?: string;
}) {
    return (
        <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-c-accent-text uppercase">
                {eyebrow}
            </p>
            <h2
                id={titleId}
                className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl"
            >
                {title}
            </h2>
            {text && <p className="mt-4 text-lg text-c-muted">{text}</p>}
        </div>
    );
}

function Point({
    icon: Icon,
    children,
}: {
    icon: typeof Check;
    children: ReactNode;
}) {
    return (
        <li className="flex gap-3">
            <Icon
                className="mt-0.5 size-5 shrink-0 text-c-accent-text"
                aria-hidden="true"
            />
            <span>{children}</span>
        </li>
    );
}

function FramedPhoto({
    photo,
    badge,
    portrait = false,
}: {
    photo: Photo;
    badge?: string;
    portrait?: boolean;
}) {
    return (
        <div className="relative">
            <div
                aria-hidden="true"
                className="absolute -inset-3 -z-0 rounded-3xl bg-c-accent/10 sm:-inset-4"
            />
            <img
                src={photo.src}
                width={photo.width}
                height={photo.height}
                alt=""
                loading="lazy"
                className={cn(
                    'relative w-full rounded-2xl object-cover shadow-xl',
                    portrait ? 'aspect-[4/5] lg:aspect-[3/4]' : 'aspect-[4/3]',
                )}
            />
            {badge && (
                <p className="absolute start-4 bottom-4 rounded-full bg-c-surface/95 px-3 py-1.5 text-sm font-semibold shadow">
                    {badge}
                </p>
            )}
        </div>
    );
}

function RoleSection({
    id,
    eyebrow,
    title,
    photo,
    points,
    action,
    reversed = false,
    tinted = false,
    portrait = false,
}: {
    id: string;
    eyebrow: string;
    title: string;
    photo: Photo;
    points: string[];
    action: ReactNode;
    reversed?: boolean;
    tinted?: boolean;
    portrait?: boolean;
}) {
    return (
        <section
            id={id}
            aria-labelledby={`${id}-title`}
            className={cn(
                'scroll-mt-20',
                tinted && 'border-y border-c-line bg-c-surface',
            )}
        >
            <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
                <div className={cn(reversed && 'lg:order-2')}>
                    <FramedPhoto photo={photo} portrait={portrait} />
                </div>
                <div>
                    <SectionIntro
                        eyebrow={eyebrow}
                        titleId={`${id}-title`}
                        title={title}
                    />
                    <ul className="mt-8 grid gap-3">
                        {points.map((point) => (
                            <Point key={point} icon={Check}>
                                {point}
                            </Point>
                        ))}
                    </ul>
                    <div className="mt-8">{action}</div>
                </div>
            </div>
        </section>
    );
}
