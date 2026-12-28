<?php

namespace Database\Seeders;

use App\Enums\CommitteeType;
use App\Enums\ConferenceStatus;
use App\Enums\EstablishmentRole;
use App\Enums\FeeCategory;
use App\Enums\PartnerKind;
use App\Enums\PresentationType;
use App\Enums\Publisher;
use App\Enums\Recommendation;
use App\Enums\ReviewCriterion;
use App\Enums\RevisionKind;
use App\Enums\SessionType;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use App\Models\Establishment;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * One fictional conference with realistic content, used to design and demo
 * the public site. The establishment, the conference and every person named
 * here are invented.
 */
class DemoConferenceSeeder extends Seeder
{
    public function run(): void
    {
        $establishment = Establishment::create([
            'name' => 'Faculté des Sciences et Techniques (démo)',
            'slug' => 'fst-demo',
            'city' => 'Tanger',
        ]);

        $admin = User::factory()->create([
            'name' => 'Admin Démo',
            'email' => 'admin@example.com',
        ]);
        $establishment->addMember($admin, EstablishmentRole::Owner);

        $conference = $establishment->conferences()->create([
            'slug' => 'cimsa-2027',
            'acronym' => 'CIMSA 2027',
            'name' => [
                'fr' => 'Conférence internationale sur la modélisation et les systèmes appliqués',
                'en' => 'International Conference on Modelling and Applied Systems',
            ],
            'tagline' => [
                'fr' => 'Trois jours de recherche en modélisation, données et systèmes intelligents, face au détroit.',
                'en' => 'Three days of research on modelling, data and intelligent systems, facing the strait.',
            ],
            'description' => [
                'fr' => "CIMSA réunit doctorants, chercheurs et industriels autour de la modélisation mathématique, de la science des données et des systèmes intelligents. Les articles acceptés sont présentés en session orale ou en poster, après évaluation par au moins deux membres du comité scientifique.\n\nLa conférence se tient en présentiel à Tanger. Les présentations se font en français ou en anglais.",
                'en' => "CIMSA brings together PhD students, researchers and practitioners working on mathematical modelling, data science and intelligent systems. Accepted papers are presented as talks or posters, after review by at least two members of the scientific committee.\n\nThe conference is held in person in Tangier. Talks are given in French or English.",
            ],
            'status' => ConferenceStatus::Published,
            'default_locale' => 'fr',
            'locales' => ['fr', 'en', 'ar'],
            'submission_deadline' => '2027-01-31',
            'notification_date' => '2027-03-15',
            'final_version_deadline' => '2027-04-10',
            'starts_on' => '2027-05-13',
            'ends_on' => '2027-05-15',
            'venue' => [
                'fr' => 'Faculté des Sciences et Techniques, Tanger',
                'en' => 'Faculty of Sciences and Techniques, Tangier',
            ],
            'city_name' => ['fr' => 'Tanger', 'en' => 'Tangier', 'ar' => 'طنجة'],
            'city_description' => [
                'fr' => "Tanger est posée à la pointe nord du Maroc, là où l'Atlantique rencontre la Méditerranée. Par temps clair, on voit l'Espagne depuis la kasbah, à moins de trente kilomètres.\n\nLa ville est reliée à Casablanca en un peu plus de deux heures par le train à grande vitesse Al Boraq, et son aéroport Ibn Battouta dessert plusieurs villes européennes. Le mois de mai est doux et sec, autour de 22 °C en journée.",
                'en' => "Tangier sits at the northern tip of Morocco, where the Atlantic meets the Mediterranean. On a clear day you can see Spain from the kasbah, less than thirty kilometres away.\n\nThe city is a little over two hours from Casablanca on the Al Boraq high-speed train, and Ibn Battouta airport serves several European cities. May is mild and dry, around 22 °C during the day.",
            ],
            'accent_color' => '#0F5B6E',
            'currency' => 'MAD',
            'contact_email' => 'contact@example.com',
            'max_pages' => 8,
            'guidelines' => [
                'fr' => "Rédigez l'article en français ou en anglais, sur deux colonnes.\n\nPour l'évaluation en simple aveugle, laissez vos noms et vos affiliations.",
                'en' => "Write the paper in French or English, in two columns.\n\nReviews are single blind: keep your names and affiliations.",
            ],
            'copyright_required' => true,
            'copyright_publisher' => Publisher::Other,
            'registration_open' => true,
            'registration_closes_on' => '2027-05-10',
            'registration_note' => [
                'fr' => 'Exemple de démonstration : indiquez ici vos coordonnées bancaires et la référence à rappeler.',
                'en' => 'Demo example: give your bank details here, and the reference to quote.',
            ],
            'offers_online' => true,
            'early_until' => '2027-04-15',
            'second_currency' => 'EUR',
            'member_organisation' => 'Société savante (démo)',
            'member_discount' => 20,
            'in_person_extra' => 500,
            'second_in_person_extra' => 50,
            'signatory_name' => 'Pr. Salma Bennani',
            'signatory_role' => "Présidente du comité d'organisation",
        ]);

        $coOrganiser = User::factory()->create([
            'name' => 'Imane Tahiri (démo)',
            'email' => 'organiser@example.com',
        ]);
        $conference->addOrganiser($coOrganiser);

        $topics = [
            ['Modélisation mathématique et simulation numérique', 'Mathematical modelling and numerical simulation', 'Équations aux dérivées partielles, optimisation, calcul scientifique.', 'Partial differential equations, optimisation, scientific computing.'],
            ['Science des données et apprentissage automatique', 'Data science and machine learning', 'Apprentissage statistique, apprentissage profond, données massives.', 'Statistical learning, deep learning, large-scale data.'],
            ['Systèmes embarqués et Internet des objets', 'Embedded systems and the Internet of Things', 'Capteurs, réseaux à faible consommation, traitement en périphérie.', 'Sensors, low-power networks, edge processing.'],
            ['Énergies renouvelables et réseaux intelligents', 'Renewable energy and smart grids', 'Solaire, éolien, stockage, pilotage des réseaux.', 'Solar, wind, storage, grid control.'],
            ['Traitement automatique des langues', 'Natural language processing', 'Arabe, darija et amazighe, ressources et modèles pour les langues peu dotées.', 'Arabic, Darija and Amazigh; resources and models for low-resource languages.'],
            ['Systèmes d\'information et cybersécurité', 'Information systems and cybersecurity', 'Architectures, protection des données, détection d\'intrusions.', 'Architectures, data protection, intrusion detection.'],
        ];

        foreach ($topics as $position => [$fr, $en, $descriptionFr, $descriptionEn]) {
            $conference->topics()->create([
                'name' => ['fr' => $fr, 'en' => $en],
                'description' => ['fr' => $descriptionFr, 'en' => $descriptionEn],
                'position' => $position,
            ]);
        }

        $fees = [
            [FeeCategory::Student, [1500, 2000, 150, 200], 'Doctorants et étudiants en master, sur présentation de la carte d\'étudiant.', 'PhD and master\'s students, on presentation of a student card.'],
            [FeeCategory::Researcher, [2500, 3000, 250, 300], 'Enseignants-chercheurs et chercheurs d\'établissements publics ou privés.', 'Faculty members and researchers from public or private institutions.'],
            [FeeCategory::Industrial, [4000, 4500, 400, 450], 'Participants issus d\'une entreprise.', 'Participants attending on behalf of a company.'],
            [FeeCategory::International, [4500, 5000, 420, 470], 'Participants venant d\'un établissement hors du Maroc.', 'Participants from an institution outside Morocco.'],
        ];

        foreach ($fees as $position => [$category, $prices, $fr, $en]) {
            $conference->fees()->create([
                'category' => $category,
                'amount' => $prices[0],
                'late_amount' => $prices[1],
                'second_amount' => $prices[2],
                'second_late_amount' => $prices[3],
                'description' => ['fr' => $fr, 'en' => $en],
                'position' => $position,
            ]);
        }

        $committees = [
            CommitteeType::Organisation->value => [
                ['Pr. Salma Bennani', 'FST (démo), Tanger', 'Maroc', 'Présidente', 'Chair'],
                ['Pr. Youssef El Amrani', 'FST (démo), Tanger', 'Maroc', 'Vice-président', 'Vice-chair'],
                ['Dr. Imane Tahiri', 'FST (démo), Tanger', 'Maroc', 'Trésorière', 'Treasurer'],
                ['Dr. Omar Lahlou', 'FST (démo), Tanger', 'Maroc', null, null],
                ['Hajar Ziani', 'Doctorante, FST (démo)', 'Maroc', null, null],
                ['Mehdi Ouazzani', 'Doctorant, FST (démo)', 'Maroc', null, null],
            ],
            CommitteeType::Scientific->value => [
                ['Pr. Karim Idrissi', 'Université (démo), Rabat', 'Maroc', 'Président', 'Chair'],
                ['Pr. Nadia Cherkaoui', 'Université (démo), Fès', 'Maroc', null, null],
                ['Pr. Laurent Mercier', 'Université (démo), Lyon', 'France', null, null],
                ['Pr. Ana Ruiz Moreno', 'Universidad (demo), Granada', 'Espagne', null, null],
                ['Pr. Hatem Ben Salah', 'Université (démo), Tunis', 'Tunisie', null, null],
                ['Dr. Fatima Zahra Alaoui', 'Université (démo), Marrakech', 'Maroc', null, null],
                ['Dr. Amadou Diallo', 'Université (démo), Dakar', 'Sénégal', null, null],
                ['Dr. Sofia Marchetti', 'Università (demo), Bologna', 'Italie', null, null],
            ],
            CommitteeType::Programme->value => [
                ['Pr. Rachid Benjelloun', 'FST (démo), Tanger', 'Maroc', 'Président', 'Chair'],
                ['Dr. Leila Haddad', 'Université (démo), Oujda', 'Maroc', null, null],
                ['Dr. Yassine Mansouri', 'Université (démo), Agadir', 'Maroc', null, null],
                ['Dr. Claire Fontaine', 'Université (démo), Toulouse', 'France', null, null],
            ],
        ];

        $position = 0;
        foreach ($committees as $type => $members) {
            $committee = $conference->committees()->create(['type' => $type, 'position' => $position++]);

            foreach ($members as $index => [$name, $affiliation, $country, $roleFr, $roleEn]) {
                $committee->members()->create([
                    'name' => $name,
                    'affiliation' => $affiliation,
                    'country' => $country,
                    'role' => $roleFr ? ['fr' => $roleFr, 'en' => $roleEn] : null,
                    'position' => $index,
                ]);
            }
        }

        $amphi = ['fr' => 'Amphithéâtre A', 'en' => 'Lecture hall A'];
        $hall = ['fr' => 'Hall principal', 'en' => 'Main hall'];
        $roomB = ['fr' => 'Salle B12', 'en' => 'Room B12'];

        $sessions = [
            ['2027-05-13', '08:30', '09:30', SessionType::Break, 'Accueil et remise des badges', 'Registration and badges', null, $hall],
            ['2027-05-13', '09:30', '10:00', SessionType::Ceremony, 'Ouverture de la conférence', 'Opening ceremony', null, $amphi],
            ['2027-05-13', '10:00', '11:00', SessionType::Keynote, 'Modéliser l\'incertitude dans les systèmes énergétiques', 'Modelling uncertainty in energy systems', 'Pr. Laurent Mercier', $amphi],
            ['2027-05-13', '11:00', '11:30', SessionType::Break, 'Pause café', 'Coffee break', null, $hall],
            ['2027-05-13', '11:30', '13:00', SessionType::Session, 'Session 1 : modélisation et simulation', 'Session 1: modelling and simulation', null, $amphi],
            ['2027-05-13', '13:00', '14:30', SessionType::Break, 'Déjeuner', 'Lunch', null, $hall],
            ['2027-05-13', '14:30', '16:00', SessionType::Session, 'Session 2 : science des données', 'Session 2: data science', null, $amphi],
            ['2027-05-13', '16:15', '17:30', SessionType::Session, 'Session posters', 'Poster session', null, $hall],

            ['2027-05-14', '09:00', '10:00', SessionType::Keynote, 'Des modèles de langue pour l\'arabe et la darija', 'Language models for Arabic and Darija', 'Pr. Nadia Cherkaoui', $amphi],
            ['2027-05-14', '10:00', '10:30', SessionType::Break, 'Pause café', 'Coffee break', null, $hall],
            ['2027-05-14', '10:30', '12:30', SessionType::Session, 'Session 3 : systèmes embarqués et IoT', 'Session 3: embedded systems and IoT', null, $amphi],
            ['2027-05-14', '10:30', '12:30', SessionType::Workshop, 'Atelier doctorants : rédiger et soumettre un premier article', 'PhD workshop: writing and submitting a first paper', 'Dr. Imane Tahiri', $roomB],
            ['2027-05-14', '12:30', '14:00', SessionType::Break, 'Déjeuner', 'Lunch', null, $hall],
            ['2027-05-14', '14:00', '16:00', SessionType::Session, 'Session 4 : énergies renouvelables', 'Session 4: renewable energy', null, $amphi],
            ['2027-05-14', '19:30', '22:00', SessionType::Ceremony, 'Dîner de gala', 'Gala dinner', null, ['fr' => 'Médina de Tanger', 'en' => 'Tangier medina']],

            ['2027-05-15', '09:00', '10:30', SessionType::Session, 'Session 5 : cybersécurité et systèmes d\'information', 'Session 5: cybersecurity and information systems', null, $amphi],
            ['2027-05-15', '10:30', '11:00', SessionType::Break, 'Pause café', 'Coffee break', null, $hall],
            ['2027-05-15', '11:00', '12:00', SessionType::Ceremony, 'Prix du meilleur article et clôture', 'Best paper award and closing', null, $amphi],
            ['2027-05-15', '14:00', '18:00', SessionType::Ceremony, 'Visite guidée : kasbah, cap Spartel et grottes d\'Hercule', 'Guided visit: kasbah, Cape Spartel and the Caves of Hercules', null, ['fr' => 'Départ du hall principal', 'en' => 'Leaving from the main hall']],
        ];

        foreach ($sessions as [$day, $start, $end, $type, $fr, $en, $speaker, $location]) {
            $conference->sessions()->create([
                'day' => $day,
                'starts_at' => $start,
                'ends_at' => $end,
                'type' => $type,
                'title' => ['fr' => $fr, 'en' => $en],
                'speaker' => $speaker,
                'location' => $location,
            ]);
        }

        $monuments = [
            ['La kasbah et son musée', 'The kasbah and its museum', "L'ancienne citadelle domine la médina et le détroit. Le palais Dar el Makhzen abrite le musée des cultures méditerranéennes.", 'The old citadel overlooks the medina and the strait. The Dar el Makhzen palace houses the museum of Mediterranean cultures.'],
            ['Le cap Spartel', 'Cape Spartel', "À quatorze kilomètres à l'ouest, un phare de 1864 marque l'entrée du détroit de Gibraltar, là où se rejoignent l'Atlantique et la Méditerranée.", 'Fourteen kilometres to the west, a lighthouse from 1864 marks the entrance to the Strait of Gibraltar, where the Atlantic and the Mediterranean meet.'],
            ['Les grottes d\'Hercule', 'The Caves of Hercules', "Des grottes ouvertes sur l'océan, dont l'ouverture dessine une silhouette souvent comparée à la carte de l'Afrique.", 'Sea caves open to the ocean, whose mouth forms an outline often compared to the map of Africa.'],
            ['Le Grand Socco et la médina', 'The Grand Socco and the medina', 'La place du 9 Avril 1947 fait le lien entre la ville nouvelle et la médina, ses ruelles, ses marchés et le Petit Socco.', 'The 9 April 1947 square links the new town and the medina, with its lanes, markets and the Petit Socco.'],
        ];

        foreach ($monuments as $position => [$fr, $en, $descriptionFr, $descriptionEn]) {
            $conference->monuments()->create([
                'name' => ['fr' => $fr, 'en' => $en],
                'description' => ['fr' => $descriptionFr, 'en' => $descriptionEn],
                'position' => $position,
            ]);
        }

        $this->seedHighlights($conference);
        $this->seedCallForPapers($conference);
    }

    private function seedHighlights(Conference $conference): void
    {
        $conference->speakers()->createMany([
            [
                'name' => 'Pr. Laurent Mercier',
                'affiliation' => 'Université (démo), Lyon',
                'country' => 'France',
                'talk_title' => ['fr' => 'Modéliser l\'incertitude dans les systèmes énergétiques', 'en' => 'Modelling uncertainty in energy systems'],
                'bio' => ['fr' => 'Travaille sur la quantification des incertitudes et la prévision de la production renouvelable.', 'en' => 'Works on uncertainty quantification and renewable production forecasting.'],
                'position' => 0,
            ],
            [
                'name' => 'Pr. Nadia Cherkaoui',
                'affiliation' => 'Université (démo), Fès',
                'country' => 'Maroc',
                'talk_title' => ['fr' => 'Des modèles de langue pour l\'arabe et la darija', 'en' => 'Language models for Arabic and Darija'],
                'bio' => ['fr' => 'Construit des ressources linguistiques ouvertes pour les langues peu dotées.', 'en' => 'Builds open language resources for low-resource languages.'],
                'position' => 1,
            ],
        ]);

        $special = $conference->specialSessions()->create([
            'title' => ['fr' => 'Intelligence artificielle frugale', 'en' => 'Frugal artificial intelligence'],
            'description' => ['fr' => 'Modèles compacts, apprentissage avec peu de données et coût énergétique du calcul.', 'en' => 'Compact models, learning from little data and the energy cost of computing.'],
            'chair' => 'Dr. Yassine Mansouri',
            'chair_affiliation' => 'Université (démo), Agadir',
            'contact_email' => 'session@example.com',
            'position' => 0,
        ]);

        $conference->sessions()->create([
            'day' => '2027-05-13',
            'starts_at' => '14:30',
            'ends_at' => '16:00',
            'type' => SessionType::Session,
            'special_session_id' => $special->id,
            'title' => $special->title,
            'speaker' => $special->chair,
            'location' => ['fr' => 'Salle B12', 'en' => 'Room B12'],
        ]);

        $conference->partners()->createMany([
            ['name' => 'Faculté des Sciences et Techniques (démo)', 'kind' => PartnerKind::Organiser, 'position' => 0],
            ['name' => 'Société savante (démo)', 'kind' => PartnerKind::Technical, 'position' => 1],
            ['name' => 'Laboratoire associé (démo)', 'kind' => PartnerKind::Collaborator, 'position' => 2],
            ['name' => 'Entreprise partenaire (démo)', 'kind' => PartnerKind::Sponsor, 'position' => 3],
        ]);
    }

    /**
     * Two reviewers, one author and five papers, one at each stage of the
     * cycle. Every account's password is "password".
     */
    private function seedCallForPapers(Conference $conference): void
    {
        $reviewers = [
            User::factory()->create(['name' => 'Karim Benali (démo)', 'email' => 'reviewer@example.com', 'affiliation' => 'Université (démo), Rabat', 'expertise' => 'réseaux récurrents, optimisation, énergie']),
            User::factory()->create(['name' => 'Nadia Alaoui (démo)', 'email' => 'reviewer2@example.com', 'affiliation' => 'Université (démo), Fès', 'expertise' => 'darija, traitement automatique des langues, classification']),
        ];

        foreach ($reviewers as $reviewer) {
            $conference->addReviewer($reviewer);
        }

        $author = User::factory()->create(['name' => 'Youssef Amrani (démo)', 'email' => 'author@example.com', 'affiliation' => 'Université de démonstration']);
        $topics = $conference->topics()->pluck('id');

        $papers = [
            ['Prévision de la demande électrique par réseaux récurrents', SubmissionStatus::Submitted, []],
            ['Optimisation de tournées de livraison sous contraintes de temps', SubmissionStatus::UnderReview, [
                [0, 4, Recommendation::Accept, 'Problème bien posé et résultats convaincants. La comparaison avec les heuristiques classiques gagnerait à inclure un jeu de données public.'],
                [1, null, null, null],
            ]],
            ['Jumeau numérique d’une ligne de production textile', SubmissionStatus::Accepted, [
                [0, 5, Recommendation::Accept, 'Contribution originale et bien validée sur un cas industriel réel. Quelques coquilles à corriger.'],
                [1, 4, Recommendation::Accept, 'Article clair. Préciser la fréquence de synchronisation du jumeau avec les capteurs.'],
            ]],
            ['Une méthode de classification de textes en darija', SubmissionStatus::Rejected, [
                [0, 2, Recommendation::Reject, 'Le corpus est trop petit pour soutenir les conclusions, et la méthode n’est pas comparée à l’état de l’art.'],
                [1, 2, Recommendation::Reject, 'Sujet intéressant mais protocole expérimental insuffisamment décrit.'],
            ]],
            ['Détection d’anomalies dans les réseaux d’irrigation connectés', SubmissionStatus::RevisionRequested, [
                [0, 3, Recommendation::MajorRevision, 'Le problème est important, mais l’évaluation repose sur un seul site. Ajouter un second jeu de mesures.'],
                [1, 4, Recommendation::MinorRevision, 'Bonne base. Préciser le choix des seuils et relire la section 3.'],
            ]],
        ];

        foreach ($papers as $index => [$title, $status, $reviews]) {
            $path = "submissions/{$conference->id}/demo-".($index + 1).'.pdf';
            Storage::disk('local')->put($path, $this->pdf($title));

            $submission = $conference->submissions()->create([
                'user_id' => $author->id,
                'topic_id' => $topics[$index % $topics->count()],
                'number' => $index + 1,
                'title' => $title,
                'abstract' => 'Résumé de démonstration. Cet article fictif sert à montrer le cycle de soumission : enregistrement, évaluation par deux membres du comité de lecture, puis décision du comité d’organisation.',
                'keywords' => 'démonstration, évaluation, cycle de soumission',
                'authors' => [
                    ['name' => $author->name, 'email' => $author->email, 'affiliation' => 'Université de démonstration', 'corresponding' => true],
                    ['name' => 'Salma Idrissi (démo)', 'email' => 'salma.idrissi@example.com', 'affiliation' => 'École de démonstration'],
                ],
                'status' => $status,
                'locale' => 'fr',
                'file_path' => $path,
                'pages' => 1,
                'originality_accepted_at' => now(),
                'presentation' => PresentationType::Oral,
                'decided_at' => $status->isDecided() ? now() : null,
                'decision_message' => $status === SubmissionStatus::Accepted ? 'Merci de tenir compte des remarques des évaluateurs dans la version finale.' : null,
            ]);

            foreach ($reviews as [$reviewer, $score, $recommendation, $comments]) {
                $submission->reviews()->create([
                    'user_id' => $reviewers[$reviewer]->id,
                    'due_on' => '2027-03-01',
                    'score' => $score,
                    'recommendation' => $recommendation,
                    'comments' => $comments,
                    // Without a score, the review is still to be written.
                    ...($score === null ? [] : [
                        'criteria' => array_fill_keys(array_column(ReviewCriterion::cases(), 'value'), $score),
                        'confidence' => 4,
                        'submitted_at' => now(),
                    ]),
                ]);
            }

            if ($status === SubmissionStatus::RevisionRequested) {
                $submission->revisions()->create([
                    'round' => 1,
                    'kind' => RevisionKind::Major,
                    'message' => 'Merci de répondre à chaque remarque et de compléter l’évaluation.',
                    'due_on' => '2027-03-10',
                ]);
            }
        }
    }

    /** A one-page PDF showing the paper's title, so downloads open. */
    private function pdf(string $title): string
    {
        $text = str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], iconv('UTF-8', 'Windows-1252//TRANSLIT', $title) ?: 'Demo');
        $stream = "BT /F1 16 Tf 60 760 Td ({$text}) Tj 0 -30 Td /F1 11 Tf (Article de demonstration - CIMSA 2027) Tj ET";
        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
            '<< /Length '.strlen($stream)." >>\nstream\n{$stream}\nendstream",
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
        ];

        $pdf = "%PDF-1.4\n";
        $offsets = [];

        foreach ($objects as $number => $object) {
            $offsets[] = strlen($pdf);
            $pdf .= ($number + 1)." 0 obj\n{$object}\nendobj\n";
        }

        $xref = strlen($pdf);
        $pdf .= 'xref'."\n0 ".(count($objects) + 1)."\n0000000000 65535 f \n";

        foreach ($offsets as $offset) {
            $pdf .= sprintf("%010d 00000 n \n", $offset);
        }

        return $pdf.'trailer << /Size '.(count($objects) + 1)." /Root 1 0 R >>\nstartxref\n{$xref}\n%%EOF\n";
    }
}
