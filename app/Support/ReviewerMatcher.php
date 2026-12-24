<?php

namespace App\Support;

use App\Models\Submission;
use App\Models\User;
use Illuminate\Support\Str;

/**
 * Suggests reviewers for a paper by looking for their declared subjects in
 * its title, keywords, topic and abstract. Deliberately simple: organisers
 * see which subjects matched and can judge the suggestion themselves.
 */
class ReviewerMatcher
{
    /** Mail providers that say nothing about where someone works. */
    private const PUBLIC_MAIL = ['gmail.com', 'yahoo.com', 'yahoo.fr', 'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr', 'live.fr', 'icloud.com', 'proton.me', 'protonmail.com'];

    /** @return list<string> The reviewer's subjects found in the paper. */
    public static function matches(Submission $submission, User $reviewer): array
    {
        $topic = $submission->topic;
        $text = ' '.self::normalise(implode(' ', [
            $submission->title,
            $submission->keywords,
            $submission->abstract,
            $topic ? implode(' ', [...($topic->name ?? []), ...($topic->description ?? [])]) : '',
        ])).' ';

        return array_values(array_filter(
            SubmissionForm::keywords($reviewer->expertise),
            fn (string $term) => self::normalise($term) !== '' && str_contains($text, ' '.self::normalise($term).' '),
        ));
    }

    /** Same institution as an author: not forbidden, but worth a second look. */
    public static function sharesInstitution(Submission $submission, User $reviewer): bool
    {
        $affiliation = self::normalise((string) $reviewer->affiliation);
        $domain = Str::lower(Str::after($reviewer->email, '@'));

        return collect($submission->authors)->contains(function (array $author) use ($affiliation, $domain) {
            $sameDomain = ! in_array($domain, self::PUBLIC_MAIL, true)
                && Str::lower(Str::after($author['email'], '@')) === $domain;

            return $sameDomain || ($affiliation !== '' && self::normalise((string) ($author['affiliation'] ?? '')) === $affiliation);
        });
    }

    private static function normalise(string $text): string
    {
        return trim((string) preg_replace('/[^\p{L}\p{N}]+/u', ' ', Str::lower(Str::ascii($text) ?: $text)));
    }
}
