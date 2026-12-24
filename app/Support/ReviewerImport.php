<?php

namespace App\Support;

use App\Enums\ConferenceRole;
use App\Models\Conference;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

/**
 * Reads a list of reviewers from Excel or CSV. Columns are recognised by
 * their heading, in French or English; without headings, the column that
 * holds addresses is the email and the first other one is the name.
 */
class ReviewerImport
{
    public const LIMIT = 500;

    private const HEADINGS = [
        'email' => ['email', 'e-mail', 'mail', 'courriel', 'adresse e-mail', 'adresse email', 'adresse mail'],
        'name' => ['nom', 'name', 'nom complet', 'full name', 'nom et prenom', 'last name'],
        'first_name' => ['prenom', 'first name'],
        'expertise' => ['expertise', 'domaines', 'domaine', 'specialite', 'specialites', 'mots-cles', 'keywords', 'topics', 'thematiques'],
    ];

    /**
     * Each row's state says what importing will do with it: only "ready" rows
     * are invited; "invited", "member", "duplicate" and "invalid" are skipped.
     *
     * @return list<array{name: string, email: string, expertise: string, state: string}>
     */
    public static function read(Conference $conference, UploadedFile $file): array
    {
        $rows = Spreadsheet::read($file, self::LIMIT + 1);
        $columns = self::columns($rows[0] ?? []);

        if (isset($columns['heading'])) {
            array_shift($rows);
        }

        $members = $conference->reviewers()->pluck('email')->map(fn (string $email) => Str::lower($email));
        $invited = $conference->invitations()
            ->where('role', ConferenceRole::Reviewer)
            ->whereNull('accepted_at')
            ->pluck('email');
        $seen = [];

        return array_map(function (array $row) use ($columns, $members, $invited, &$seen) {
            $cell = fn (string $key) => isset($columns[$key]) ? ($row[$columns[$key]] ?? '') : '';
            $email = Str::lower($cell('email'));

            $state = match (true) {
                filter_var($email, FILTER_VALIDATE_EMAIL) === false || strlen($email) > 160 => 'invalid',
                isset($seen[$email]) => 'duplicate',
                $members->contains($email) => 'member',
                $invited->contains($email) => 'invited',
                default => 'ready',
            };
            $seen[$email] = true;

            return [
                'name' => Str::limit(trim($cell('first_name').' '.$cell('name')), 160, ''),
                'email' => Str::limit($email, 200, ''),
                'expertise' => Str::limit($cell('expertise'), 500, ''),
                'state' => $state,
            ];
        }, array_slice($rows, 0, self::LIMIT));
    }

    /**
     * @param  array<int, string>  $first
     * @return array<string, int> Column positions, plus "heading" when the first row holds titles.
     */
    private static function columns(array $first): array
    {
        $columns = [];

        foreach ($first as $index => $title) {
            foreach (self::HEADINGS as $key => $names) {
                if (! isset($columns[$key]) && in_array(Str::lower(Str::ascii(trim($title))), $names, true)) {
                    $columns[$key] = $index;
                }
            }
        }

        if (isset($columns['email'])) {
            return [...$columns, 'heading' => 0];
        }

        $email = collect($first)->search(fn (string $cell) => str_contains($cell, '@'));
        $email = $email === false ? 0 : $email;

        return ['email' => $email, 'name' => $email === 0 ? 1 : 0];
    }
}
