<?php

use App\Enums\EstablishmentRole;
use App\Models\Conference;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

beforeEach(fn () => Storage::fake('public'));

function imageConference(): array
{
    $conference = Conference::factory()->create();
    $admin = User::factory()->create();
    $conference->establishment->addMember($admin, EstablishmentRole::Admin);

    return [$conference, $admin];
}

test('a cover replaces the previous one and reaches the public site', function () {
    [$conference, $admin] = imageConference();
    $url = "/admin/conferences/{$conference->id}/cover";

    $this->actingAs($admin)->post($url, ['image' => UploadedFile::fake()->image('a.jpg', 1600, 900)]);
    $first = $conference->fresh()->cover_image_path;
    $this->actingAs($admin)->post($url, ['image' => UploadedFile::fake()->image('b.png', 1600, 900)]);
    $second = $conference->fresh()->cover_image_path;

    Storage::disk('public')->assertMissing($first);
    Storage::disk('public')->assertExists($second);

    $this->get($conference->path())->assertInertia(fn (Assert $page) => $page
        ->where('conference.coverImage', Storage::disk('public')->url($second)));

    $this->actingAs($admin)->delete($url);
    Storage::disk('public')->assertMissing($second);
    expect($conference->fresh()->cover_image_path)->toBeNull();
});

test('covers must be large enough images', function () {
    [$conference, $admin] = imageConference();
    $url = "/admin/conferences/{$conference->id}/cover";

    $this->actingAs($admin)->post($url, ['image' => UploadedFile::fake()->image('small.jpg', 400, 300)])
        ->assertSessionHasErrors('image');
    $this->actingAs($admin)->post($url, ['image' => UploadedFile::fake()->create('doc.pdf', 10, 'application/pdf')])
        ->assertSessionHasErrors('image');

    expect($conference->fresh()->cover_image_path)->toBeNull();
});

test('monument photos stay inside their conference and leave with their monument', function () {
    [$conference, $admin] = imageConference();
    $monument = $conference->monuments()->create(['name' => ['fr' => 'Kasbah'], 'position' => 0]);
    $foreign = Conference::factory()->create()->monuments()->create(['name' => ['fr' => 'Ailleurs'], 'position' => 0]);
    $image = fn () => ['image' => UploadedFile::fake()->image('m.jpg', 900, 600)];

    $this->actingAs($admin)
        ->post("/admin/conferences/{$conference->id}/monuments/{$foreign->id}/image", $image())
        ->assertNotFound();

    $this->actingAs($admin)
        ->post("/admin/conferences/{$conference->id}/monuments/{$monument->id}/image", $image())
        ->assertRedirect();
    $path = $monument->fresh()->image_path;
    Storage::disk('public')->assertExists($path);

    // Saving the city without the monument deletes it, and its photo.
    $this->actingAs($admin)->put("/admin/conferences/{$conference->id}/city", ['monuments' => []]);
    Storage::disk('public')->assertMissing($path);
});
