<?php

namespace Database\Factories;

use App\Enums\ConferenceStatus;
use App\Models\Conference;
use App\Models\Establishment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Conference>
 */
class ConferenceFactory extends Factory
{
    public function definition(): array
    {
        return [
            'establishment_id' => Establishment::factory(),
            'slug' => fake()->unique()->slug(2),
            'acronym' => strtoupper(fake()->lexify('?????')).' 2027',
            'name' => ['fr' => 'Conférence de test', 'en' => 'Test conference'],
            'status' => ConferenceStatus::Published,
            'default_locale' => 'fr',
            'locales' => ['fr', 'en'],
            'submission_deadline' => '2027-01-31',
            'notification_date' => '2027-03-15',
            'final_version_deadline' => '2027-04-10',
            'starts_on' => '2027-05-13',
            'ends_on' => '2027-05-15',
        ];
    }

    public function draft(): static
    {
        return $this->state(['status' => ConferenceStatus::Draft]);
    }
}
