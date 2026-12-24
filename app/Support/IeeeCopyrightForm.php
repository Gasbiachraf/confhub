<?php

namespace App\Support;

use App\Models\Submission;
use App\Models\User;

/**
 * The hidden form that opens IEEE's electronic copyright form (eCF) with a
 * paper's details already filled in. IEEE only answers for conferences it
 * has registered, which is where the publication title and the conference
 * record number (their "art source" code) come from.
 *
 * NOT YET CONFIRMED: the address and field names below follow the eCF
 * integration other conference systems use, but have not been tried against
 * IEEE with a registered conference. Do that before relying on it.
 */
class IeeeCopyrightForm
{
    private const URL = 'https://ecopyright.ieee.org/ECTT/IntroPage.jsp';

    /** @return array{action: string, fields: array<string, string>}|null */
    public static function fields(Submission $submission, User $author): ?array
    {
        $conference = $submission->conference;

        if (! $conference->copyright_title || ! $conference->copyright_record) {
            return null;
        }

        return [
            'action' => self::URL,
            'fields' => [
                'PubTitle' => $conference->copyright_title,
                'ArtTitle' => $submission->title,
                'AuthName' => collect($submission->authors)->pluck('name')->join(' and '),
                'AuthEmail' => $author->email,
                'ArtId' => (string) $submission->number,
                'ArtSource' => $conference->copyright_record,
                'rtrnurl' => url($conference->path().'/submissions/'.$submission->id),
            ],
        ];
    }
}
