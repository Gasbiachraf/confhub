<?php

return [
    'flash' => [
        'received' => 'Votre article a bien été soumis.',
        'withdrawn' => 'Votre article a été retiré.',
        'final_uploaded' => 'Version finale enregistrée.',
        'closed' => 'Les soumissions sont closes pour cette conférence.',
        'updated' => 'Modifications enregistrées.',
        'revised' => 'Version révisée envoyée.',
        'copyright' => 'Formulaire de copyright envoyé.',
        'late' => 'La date limite est dépassée.',
        'registered' => 'Votre inscription a bien été envoyée.',
        'registration_cancelled' => 'Votre inscription est annulée.',
        'registration_closed' => 'Les inscriptions sont closes pour cette conférence.',
    ],

    'rules' => [
        'keywords' => 'Indiquez entre 3 et 5 mots-clés, séparés par des virgules.',
        'corresponding' => 'Choisissez l’auteur correspondant.',
        'annexes' => 'Pas plus de :max fichiers annexes.',
        'annex_type' => 'Formats acceptés : PDF, CSV, Excel, texte, PNG, JPEG.',
        'duplicate' => 'Vous avez déjà envoyé cet article (n° :number). Modifiez-le au lieu de l’envoyer deux fois.',
        'too_many_pages' => 'Ce PDF fait :count pages. Le maximum est de :max.',
        'too_few_pages' => 'Ce PDF fait :count pages. Le minimum est de :min.',
        'originality' => 'Confirmez que ce travail est original.',
        'category' => 'Ce tarif n’est pas proposé dans cette devise.',
        'registered' => 'Vous avez déjà une inscription en cours pour ce choix.',
        'proof' => 'Joignez votre justificatif.',
        'proof_type' => 'Le justificatif doit être un PDF ou une image.',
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
        'revision_subject' => '[:conference] Article n° :number : révision demandée',
        'revision_minor_intro' => 'Votre article « :title » a été évalué. Le comité vous demande des corrections mineures.',
        'revision_major_intro' => 'Votre article « :title » a été évalué. Le comité vous demande des modifications importantes ; il sera ensuite réévalué.',
        'revision_next' => 'Envoyez la version révisée avant le :due, avec une réponse aux évaluateurs.',
        'message_from_committee' => 'Message du comité :',
        'see_reviews' => 'Voir les évaluations',

        'review_subject' => '[:conference] Nouvel article à évaluer (n° :number)',
        'review_intro' => 'Le comité de :conference vous confie l’évaluation de l’article « :title ».',
        'review_due' => 'Merci de rendre votre évaluation avant le :date.',
        'review_action' => 'Évaluer l’article',

        'invitation_subject' => 'Invitation au comité de lecture de :conference',
        'invitation_intro' => ':establishment vous invite à rejoindre le comité de lecture de :conference (:name).',
        'organiser_subject' => 'Invitation à organiser :conference',
        'organiser_intro' => ':establishment vous invite à co-organiser :conference (:name).',
        'invitation_account' => 'Connectez-vous ou créez un compte avec cette adresse e-mail (:email) pour accepter. Vous pouvez aussi décliner depuis la même page, sans compte.',
        'invitation_action' => 'Voir l’invitation',
    ],
];
