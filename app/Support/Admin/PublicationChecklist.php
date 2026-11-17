<?php

namespace App\Support\Admin;

use App\Models\Conference;

/**
 * What a conference needs before it goes public. Required items block
 * publishing; recommended ones only show up as reminders.
 */
class PublicationChecklist
{
    /**
     * @return list<array{key: string, section: string, required: bool, done: bool}>
     */
    public static function for(Conference $conference): array
    {
        $default = $conference->default_locale;

        return [
            ['key' => 'topics', 'section' => 'topics', 'required' => true, 'done' => $conference->topics()->exists()],
            ['key' => 'fees', 'section' => 'fees', 'required' => true, 'done' => $conference->fees()->exists()],
            ['key' => 'description', 'section' => 'general', 'required' => false, 'done' => filled($conference->description[$default] ?? null)],
            ['key' => 'committees', 'section' => 'committees', 'required' => false, 'done' => $conference->committees()->exists()],
            ['key' => 'programme', 'section' => 'programme', 'required' => false, 'done' => $conference->sessions()->exists()],
            ['key' => 'city', 'section' => 'city', 'required' => false, 'done' => filled($conference->city_description[$default] ?? null)],
        ];
    }

    /**
     * @param  list<array{required: bool, done: bool}>  $checklist
     */
    public static function canPublish(array $checklist): bool
    {
        foreach ($checklist as $item) {
            if ($item['required'] && ! $item['done']) {
                return false;
            }
        }

        return true;
    }
}
