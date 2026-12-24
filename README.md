# confhub

A platform for academic conferences: an institution publishes its conference site, collects papers, runs the reviews and prepares the event in one place. Conference sites are available in French, English and Arabic; the back office is in French.

Laravel 13, Inertia, React, TypeScript, Tailwind CSS 4.

## Getting started

Requires PHP 8.4.1+, Composer and Node 22.

```bash
composer setup
php artisan db:seed --class=DemoConferenceSeeder   # optional demo conference
composer dev
```

`composer dev` starts the web server, the queue worker (emails), the scheduler (reminders) and Vite.

The demo conference is at `/fst-demo/cimsa-2027`. Its accounts all use the password `password`: `admin@example.com`, `organiser@example.com`, `reviewer@example.com`, `reviewer2@example.com` and `author@example.com`.

## What it does

- **Site:** dates, topics, invited speakers, special sessions, partners, committees, programme, city.
- **Papers:** page limits and a template, 3 to 5 keywords, optional abstract deadline, annex files, corrections until the deadline.
- **Reviews:** single or double blind, four criteria and a confidence level, suggested reviewers, minor and major revisions in rounds.
- **After acceptance:** final version with a deadline, copyright form, sessions built from accepted papers, abstract book and proceedings.
- **Participants:** registration with early and late fees, two currencies, member discount, proof of status, certificates with a QR code.
- **Organisers:** co-organisers invited by email, reviewer lists imported from Excel or CSV, group emails, Excel exports.

There is no online payment yet. Registration works out the amount due and an organiser confirms it by hand.

## In production

- Run a queue worker (`php artisan queue:work`): every email is queued.
- Run the scheduler every minute (`php artisan schedule:run`): it sends the daily reminders with `conferences:remind`.
- Papers, proofs and signed forms are on the private `local` disk (`storage/app/private`). Back it up with the database.
- Set `APP_URL`: links in emails are built from it.

## Checks

```bash
composer ci:check
```

This runs the linters, the type checks (TypeScript, PHPStan level 7) and the tests.
