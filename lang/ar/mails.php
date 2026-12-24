<?php

return [
    'greeting' => 'السيد(ة) :name،',
    'hello' => 'مرحبا،',
    'signature' => 'اللجنة المنظمة لـ :conference',
    'message' => 'رسالة اللجنة:',

    'final_reminder' => [
        'subject' => '[:conference] النسخة النهائية مطلوبة قبل :date',
        'lines' => ['تم قبول بحثكم «:title»، لكننا لم نتوصل بعد بنسخته النهائية.', 'يرجى إيداعها في أجل أقصاه :date. سيُغلق الإيداع بعد هذا التاريخ.'],
        'action' => 'إيداع النسخة النهائية',
    ],
    'revision_reminder' => [
        'subject' => '[:conference] النسخة المعدلة مطلوبة قبل :date',
        'lines' => ['تنتظر اللجنة النسخة المعدلة من بحثكم «:title».', 'يرجى إرسالها في أجل أقصاه :date.'],
        'action' => 'إرسال النسخة المعدلة',
    ],
    'revision_extended' => [
        'subject' => '[:conference] أجل جديد لتعديل البحث',
        'lines' => ['أصبح لديكم إلى غاية :date لإرسال النسخة المعدلة من بحثكم «:title».'],
        'action' => 'عرض بحثي',
    ],
    'copyright_returned' => [
        'subject' => '[:conference] استمارة حقوق النشر تحتاج إلى تصحيح',
        'lines' => ['يجب تصحيح استمارة حقوق النشر الخاصة ببحثكم «:title» وإعادة إرسالها.'],
        'action' => 'عرض بحثي',
    ],
    'registration_received' => [
        'subject' => '[:conference] استلام التسجيل رقم :number',
        'lines' => ['لقد توصلنا بتسجيلكم.', 'المبلغ المستحق: :amount.', 'ستراسلكم اللجنة فور تأكيده.'],
        'action' => 'عرض تسجيلي',
    ],
    'registration_confirmed' => [
        'subject' => '[:conference] تأكيد التسجيل رقم :number',
        'lines' => ['تم تأكيد تسجيلكم. نتطلع إلى استقبالكم.'],
        'action' => 'عرض تسجيلي',
    ],
    'registration_declined' => [
        'subject' => '[:conference] تعذر تأكيد التسجيل رقم :number',
        'lines' => ['تعذر تأكيد تسجيلكم. يمكنكم إرسال تسجيل جديد بعد التصحيح.'],
        'action' => 'عرض تسجيلي',
    ],
    'certificate' => [
        'subject' => '[:conference] شهادتكم',
        'lines' => ['شهادتكم جاهزة.', 'يتيح رمز QR المطبوع عليها لأي شخص التحقق من صحتها.'],
        'action' => 'فتح الشهادة',
    ],
];
