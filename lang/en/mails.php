<?php

return [
    'greeting' => 'Dear :name,',
    'hello' => 'Hello,',
    'signature' => 'The organising committee of :conference',
    'message' => 'Message from the committee:',

    'final_reminder' => [
        'subject' => '[:conference] Final version due by :date',
        'lines' => ['Your paper “:title” is accepted, but we have not received its final version yet.', 'Please upload it by :date. Uploads close after that day.'],
        'action' => 'Upload the final version',
    ],
    'revision_reminder' => [
        'subject' => '[:conference] Revised paper due by :date',
        'lines' => ['The committee is waiting for the revised version of your paper “:title”.', 'Please send it by :date.'],
        'action' => 'Send the revised paper',
    ],
    'revision_extended' => [
        'subject' => '[:conference] New date for your revision',
        'lines' => ['You now have until :date to send the revised version of your paper “:title”.'],
        'action' => 'View my paper',
    ],
    'copyright_returned' => [
        'subject' => '[:conference] Copyright form to correct',
        'lines' => ['The copyright form for your paper “:title” needs a correction. Please upload it again.'],
        'action' => 'View my paper',
    ],
    'registration_received' => [
        'subject' => '[:conference] Registration no. :number received',
        'lines' => ['We have received your registration.', 'Amount due: :amount.', 'The committee will write to you once it is confirmed.'],
        'action' => 'View my registration',
    ],
    'registration_confirmed' => [
        'subject' => '[:conference] Registration no. :number confirmed',
        'lines' => ['Your registration is confirmed. We look forward to welcoming you.'],
        'action' => 'View my registration',
    ],
    'registration_declined' => [
        'subject' => '[:conference] Registration no. :number not confirmed',
        'lines' => ['We could not confirm your registration. You can send a corrected one.'],
        'action' => 'View my registration',
    ],
    'certificate' => [
        'subject' => '[:conference] Your certificate',
        'lines' => ['Your certificate is ready.', 'Anyone can check that it is genuine with the QR code printed on it.'],
        'action' => 'Open the certificate',
    ],
];
