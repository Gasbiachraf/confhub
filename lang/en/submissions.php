<?php

return [
    'flash' => [
        'received' => 'Your paper has been submitted.',
        'withdrawn' => 'Your paper has been withdrawn.',
        'final_uploaded' => 'Final version saved.',
        'closed' => 'Submissions are closed for this conference.',
        'updated' => 'Changes saved.',
        'revised' => 'Revised paper sent.',
        'copyright' => 'Copyright form sent.',
        'late' => 'The deadline has passed.',
        'registered' => 'Your registration has been sent.',
        'registration_cancelled' => 'Your registration is cancelled.',
        'registration_closed' => 'Registration is closed for this conference.',
    ],

    'rules' => [
        'keywords' => 'Give 3 to 5 keywords, separated by commas.',
        'corresponding' => 'Choose the corresponding author.',
        'annexes' => 'No more than :max extra files.',
        'annex_type' => 'Accepted formats: PDF, CSV, Excel, text, PNG, JPEG.',
        'duplicate' => 'You already sent this paper (no. :number). Edit it instead of sending it twice.',
        'too_many_pages' => 'This PDF has :count pages. The maximum is :max.',
        'too_few_pages' => 'This PDF has :count pages. The minimum is :min.',
        'originality' => 'Please confirm that this work is original.',
        'category' => 'This fee is not offered in this currency.',
        'registered' => 'You already have an active registration for this choice.',
        'proof' => 'Please attach your proof.',
        'proof_type' => 'The proof must be a PDF or an image.',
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
        'revision_subject' => '[:conference] Paper no. :number: revision requested',
        'revision_minor_intro' => 'Your paper “:title” has been reviewed. The committee asks for minor corrections.',
        'revision_major_intro' => 'Your paper “:title” has been reviewed. The committee asks for major changes, and will review it again afterwards.',
        'revision_next' => 'Please send the revised paper by :due, with a reply to the reviewers.',
        'message_from_committee' => 'Message from the committee:',
        'see_reviews' => 'See the reviews',
    ],
];
