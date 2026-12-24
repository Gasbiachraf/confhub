<?php

namespace App\Support\Admin;

use App\Enums\RegistrationStatus;
use App\Enums\SubmissionStatus;
use App\Models\Conference;
use Illuminate\Database\Eloquent\Model;

/**
 * Props for the conference editor. Unlike the public presenter, this sends
 * every translation (the admin edits all languages), never just one.
 */
class EditorData
{
    /**
     * Shared by every editor page: header, section navigation and checklist.
     *
     * @return array<string, mixed>
     */
    public static function summary(Conference $conference): array
    {
        $checklist = PublicationChecklist::for($conference);

        return [
            'id' => $conference->id,
            'acronym' => $conference->acronym,
            'name' => $conference->translate('name', $conference->default_locale),
            'published' => $conference->isPublished(),
            'path' => $conference->path(),
            'locales' => $conference->locales,
            'defaultLocale' => $conference->default_locale,
            'startsOn' => $conference->starts_on->toDateString(),
            'endsOn' => $conference->ends_on->toDateString(),
            'establishment' => $conference->establishment->name,
            'checklist' => $checklist,
            'canPublish' => PublicationChecklist::canPublish($checklist),
            // Papers still waiting for a decision, for the navigation badge.
            'openSubmissions' => $conference->submissions()
                ->whereIn('status', [SubmissionStatus::Submitted, SubmissionStatus::UnderReview])
                ->count(),
            'pendingRegistrations' => $conference->registrations()->where('status', RegistrationStatus::Pending)->count(),
            // Co-organisers do everything except choosing the team.
            'canManageTeam' => (bool) request()->user()?->can('manageTeam', $conference),
        ];
    }

    /**
     * A Translatable attribute as a JSON object, even when empty, so the
     * browser always receives {} and never [].
     */
    public static function translations(Model $model, string $attribute): object
    {
        return (object) ($model->getAttribute($attribute) ?? []);
    }
}
