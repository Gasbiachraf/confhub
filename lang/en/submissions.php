<?php

return [
    'flash' => [
        'received' => 'Your paper has been submitted.',
        'withdrawn' => 'Your paper has been withdrawn.',
        'final_uploaded' => 'Final version saved.',
        'closed' => 'Submissions are closed for this conference.',
    ],

    'mail' => [
        'greeting' => 'Dear :name,',
        'signature' => 'The :conference organising committee',

        'received_subject' => '[:conference] Paper #:number received',
        'received_intro' => 'We have received your paper “:title”.',
        'received_next' => 'You will be told the decision by email. You can follow its review at any time.',
        'follow' => 'Follow my paper',

        'accepted_subject' => '[:conference] Paper #:number accepted',
        'accepted_intro' => 'We are pleased to tell you that your paper “:title” has been accepted.',
        'accepted_next' => 'Please upload the final version before :date. The reviews are available in your space.',
        'rejected_subject' => '[:conference] Paper #:number: decision',
        'rejected_intro' => 'We regret to inform you that your paper “:title” was not accepted.',
        'rejected_next' => 'The reviews, which may help you improve your work, are available in your space.',
        'message_from_committee' => 'Message from the committee:',
        'see_reviews' => 'See the reviews',
    ],
];
