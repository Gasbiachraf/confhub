<?php

return [

    /*
    | Locales a conference may offer. "ar" is right-to-left.
    */
    'locales' => ['fr', 'en', 'ar'],

    /*
    | First path segments that belong to the application. An establishment
    | slug may never take one of these values.
    */
    'reserved_slugs' => [
        'admin', 'api', 'app', 'assets', 'build', 'certificates', 'conferences', 'confirm-password', 'dashboard',
        'images',
        'email', 'files', 'forgot-password', 'invitations', 'login', 'logout',
        'passkeys', 'register', 'reset-password', 'reviews', 'settings', 'storage',
        'two-factor-challenge', 'up', 'user', 'verify-email', 'well-known',
    ],

];
