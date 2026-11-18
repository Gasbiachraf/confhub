<?php

return [
    'flash' => [
        'received' => 'Votre article a bien été soumis.',
        'withdrawn' => 'Votre article a été retiré.',
        'final_uploaded' => 'Version finale enregistrée.',
        'closed' => 'Les soumissions sont closes pour cette conférence.',
    ],

    'mail' => [
        'greeting' => 'Bonjour :name,',
        'signature' => 'Le comité d’organisation de :conference',

        'received_subject' => '[:conference] Article n° :number reçu',
        'received_intro' => 'Nous avons bien reçu votre article « :title ».',
        'received_next' => 'Vous serez informé(e) par e-mail de la décision. Vous pouvez suivre son évaluation à tout moment.',
        'follow' => 'Suivre mon article',

        'accepted_subject' => '[:conference] Article n° :number accepté',
        'accepted_intro' => 'Nous avons le plaisir de vous annoncer que votre article « :title » est accepté.',
        'accepted_next' => 'Déposez la version finale avant le :date. Les évaluations sont disponibles dans votre espace.',
        'rejected_subject' => '[:conference] Article n° :number : décision',
        'rejected_intro' => 'Nous avons le regret de vous informer que votre article « :title » n’a pas été retenu.',
        'rejected_next' => 'Les évaluations, qui pourront vous aider à améliorer votre travail, sont disponibles dans votre espace.',
        'message_from_committee' => 'Message du comité :',
        'see_reviews' => 'Voir les évaluations',

        'review_subject' => '[:conference] Nouvel article à évaluer (n° :number)',
        'review_intro' => 'Le comité de :conference vous confie l’évaluation de l’article « :title ».',
        'review_due' => 'Merci de rendre votre évaluation avant le :date.',
        'review_action' => 'Évaluer l’article',

        'invitation_subject' => 'Invitation au comité de lecture de :conference',
        'invitation_intro' => ':establishment vous invite à rejoindre le comité de lecture de :conference (:name).',
        'invitation_account' => 'Connectez-vous ou créez un compte avec cette adresse e-mail (:email) pour accepter.',
        'invitation_action' => 'Voir l’invitation',
    ],
];
