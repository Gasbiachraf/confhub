<?php

namespace Database\Factories;

use App\Models\Establishment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Establishment>
 */
class EstablishmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => fake()->company().' University',
            'slug' => fake()->unique()->slug(2),
            'city' => fake()->city(),
        ];
    }
}
