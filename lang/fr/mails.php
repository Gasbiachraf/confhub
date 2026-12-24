<?php

/*
| Emails sent through App\Notifications\ConferenceMail. Each entry has a
| subject, one or more lines and an optional button. Entries for reviewers
| and organisers exist in French only, like the back office.
*/

return [
    'greeting' => 'Bonjour :name,',
    'hello' => 'Bonjour,',
    'signature' => 'Le comité d’organisation de :conference',
    'message' => 'Message du comité :',

    'final_reminder' => [
        'subject' => '[:conference] Version finale attendue avant le :date',
        'lines' => ['Votre article « :title » est accepté, mais nous n’avons pas encore reçu sa version finale.', 'Déposez-la au plus tard le :date. Après cette date, le dépôt sera fermé.'],
        'action' => 'Déposer la version finale',
    ],
    'revision_reminder' => [
        'subject' => '[:conference] Révision attendue avant le :date',
        'lines' => ['Le comité attend la version révisée de votre article « :title ».', 'Envoyez-la au plus tard le :date.'],
        'action' => 'Envoyer la version révisée',
    ],
    'revision_extended' => [
        'subject' => '[:conference] Nouveau délai pour votre révision',
        'lines' => ['Vous avez maintenant jusqu’au :date pour envoyer la version révisée de votre article « :title ».'],
        'action' => 'Voir mon article',
    ],
    'copyright_returned' => [
        'subject' => '[:conference] Formulaire de copyright à corriger',
        'lines' => ['Le formulaire de copyright de votre article « :title » doit être corrigé puis renvoyé.'],
        'action' => 'Voir mon article',
    ],
    'registration_received' => [
        'subject' => '[:conference] Inscription n° :number reçue',
        'lines' => ['Nous avons bien reçu votre inscription.', 'Montant à régler : :amount.', 'Le comité vous écrira dès qu’elle sera confirmée.'],
        'action' => 'Voir mon inscription',
    ],
    'registration_confirmed' => [
        'subject' => '[:conference] Inscription n° :number confirmée',
        'lines' => ['Votre inscription est confirmée. Nous avons hâte de vous accueillir.'],
        'action' => 'Voir mon inscription',
    ],
    'registration_declined' => [
        'subject' => '[:conference] Inscription n° :number non retenue',
        'lines' => ['Votre inscription n’a pas pu être confirmée. Vous pouvez en envoyer une nouvelle après correction.'],
        'action' => 'Voir mon inscription',
    ],
    'certificate' => [
        'subject' => '[:conference] Votre attestation',
        'lines' => ['Votre attestation est prête.', 'Le code QR imprimé dessus permet à chacun d’en vérifier l’authenticité.'],
        'action' => 'Ouvrir l’attestation',
    ],

    'review_due_soon' => [
        'subject' => '[:conference] Évaluation à rendre avant le :date',
        'lines' => ['L’évaluation de l’article n° :number « :title » est attendue pour le :date.', 'Si vous ne pouvez pas la faire, déclinez-la dès maintenant depuis la même page.'],
        'action' => 'Évaluer l’article',
    ],
    'review_overdue' => [
        'subject' => '[:conference] Évaluation en retard',
        'lines' => ['L’évaluation de l’article n° :number « :title » était attendue pour le :date.', 'Merci de la rendre dès que possible, ou de la décliner depuis la même page.'],
        'action' => 'Évaluer l’article',
    ],
    'review_round' => [
        'subject' => '[:conference] Version révisée à évaluer (n° :number)',
        'lines' => ['L’auteur a envoyé une version révisée de l’article « :title », que vous avez déjà évalué.', 'Merci de rendre votre nouvelle évaluation avant le :date.'],
        'action' => 'Évaluer la version révisée',
    ],
    'review_declined' => [
        'subject' => '[:conference] Évaluation déclinée (n° :number)',
        'lines' => [':reviewer ne pourra pas évaluer l’article « :title ». Choisissez un autre évaluateur.'],
        'action' => 'Voir l’article',
        'message' => 'Raison donnée :',
    ],
    'invitation_declined' => [
        'subject' => '[:conference] Invitation déclinée',
        'lines' => [':email a décliné votre invitation.'],
        'action' => 'Voir la conférence',
        'message' => 'Raison donnée :',
    ],
];
