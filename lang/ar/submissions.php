<?php

return [
    'flash' => [
        'received' => 'تم تقديم بحثكم بنجاح.',
        'withdrawn' => 'تم سحب بحثكم.',
        'final_uploaded' => 'تم حفظ النسخة النهائية.',
        'closed' => 'باب تقديم البحوث مغلق لهذا المؤتمر.',
        'updated' => 'تم حفظ التعديلات.',
        'revised' => 'تم إرسال النسخة المعدلة.',
        'copyright' => 'تم إرسال استمارة حقوق النشر.',
        'late' => 'انتهى الأجل المحدد.',
        'registered' => 'تم إرسال تسجيلكم بنجاح.',
        'registration_cancelled' => 'تم إلغاء تسجيلكم.',
        'registration_closed' => 'باب التسجيل مغلق لهذا المؤتمر.',
    ],

    'rules' => [
        'keywords' => 'أدخلوا من 3 إلى 5 كلمات مفتاحية تفصل بينها فواصل.',
        'corresponding' => 'اختاروا المؤلف المراسل.',
        'annexes' => 'لا يمكن إرفاق أكثر من :max ملفات.',
        'annex_type' => 'الصيغ المقبولة: PDF وCSV وExcel ونص وPNG وJPEG.',
        'duplicate' => 'لقد أرسلتم هذا البحث من قبل (رقم :number). عدّلوه بدل إرساله مرتين.',
        'too_many_pages' => 'يحتوي هذا الملف على :count صفحة، والحد الأقصى هو :max.',
        'too_few_pages' => 'يحتوي هذا الملف على :count صفحة، والحد الأدنى هو :min.',
        'originality' => 'يرجى تأكيد أصالة هذا العمل.',
        'category' => 'هذه الفئة غير متاحة بهذه العملة.',
        'registered' => 'لديكم تسجيل جارٍ لهذا الاختيار.',
        'proof' => 'يرجى إرفاق الوثيقة المثبتة.',
        'proof_type' => 'يجب أن تكون الوثيقة ملف PDF أو صورة.',
    ],

    'mail' => [
        'greeting' => 'السيد(ة) :name،',
        'signature' => 'اللجنة المنظمة لـ :conference',

        'received_subject' => '[:conference] استلام البحث رقم :number',
        'received_intro' => 'لقد استلمنا بحثكم «:title».',
        'received_next' => 'سيتم إعلامكم بالقرار عبر البريد الإلكتروني، ويمكنكم متابعة تقييمه في أي وقت.',
        'follow' => 'متابعة بحثي',

        'accepted_subject' => '[:conference] قبول البحث رقم :number',
        'accepted_intro' => 'يسعدنا إعلامكم بقبول بحثكم «:title».',
        'accepted_next' => 'يرجى إيداع النسخة النهائية قبل :date. التقييمات متاحة في فضائكم.',
        'rejected_subject' => '[:conference] البحث رقم :number: القرار',
        'rejected_intro' => 'نأسف لإعلامكم بأن بحثكم «:title» لم يُقبل.',
        'rejected_next' => 'التقييمات، التي قد تساعدكم على تحسين عملكم، متاحة في فضائكم.',
        'revision_subject' => '[:conference] البحث رقم :number: طلب تعديل',
        'revision_minor_intro' => 'تم تقييم بحثكم «:title». تطلب منكم اللجنة تصحيحات طفيفة.',
        'revision_major_intro' => 'تم تقييم بحثكم «:title». تطلب منكم اللجنة تعديلات مهمة، وسيعاد تقييمه بعد ذلك.',
        'revision_next' => 'يرجى إرسال النسخة المعدلة قبل :due مع رد على المقيّمين.',
        'message_from_committee' => 'رسالة اللجنة:',
        'see_reviews' => 'عرض التقييمات',
    ],
];
