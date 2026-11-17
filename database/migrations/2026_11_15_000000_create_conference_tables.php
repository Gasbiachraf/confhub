<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('establishments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('city')->nullable();
            $table->string('website')->nullable();
            $table->timestamps();
        });

        Schema::create('establishment_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('establishment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('role');
            $table->timestamps();

            $table->unique(['establishment_id', 'user_id']);
        });

        Schema::create('conferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('establishment_id')->constrained()->cascadeOnDelete();
            $table->string('slug');
            $table->string('acronym');
            $table->json('name');
            $table->json('tagline')->nullable();
            $table->json('description')->nullable();
            $table->string('status')->default('draft');

            $table->string('default_locale', 5)->default('fr');
            $table->json('locales');

            $table->date('starts_on');
            $table->date('ends_on');
            $table->date('submission_deadline');
            $table->date('notification_date');
            $table->date('final_version_deadline');

            $table->json('venue')->nullable();
            $table->json('city_name')->nullable();
            $table->json('city_description')->nullable();

            $table->string('accent_color', 7)->default('#0E4D64');
            $table->string('cover_image_path')->nullable();
            $table->string('currency', 3)->default('MAD');
            $table->string('contact_email')->nullable();
            $table->timestamps();

            $table->unique(['establishment_id', 'slug']);
        });

        Schema::create('fees', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->string('category');
            $table->unsignedInteger('amount');
            $table->json('description')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();

            $table->unique(['conference_id', 'category']);
        });

        Schema::create('topics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->json('name');
            $table->json('description')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();

            $table->index(['conference_id', 'position']);
        });

        Schema::create('committees', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->string('type');
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();

            $table->unique(['conference_id', 'type']);
        });

        Schema::create('committee_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('committee_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('affiliation')->nullable();
            $table->string('country')->nullable();
            $table->json('role')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();

            $table->index(['committee_id', 'position']);
        });

        Schema::create('programme_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->date('day');
            $table->time('starts_at');
            $table->time('ends_at');
            $table->string('type');
            $table->json('title');
            $table->string('speaker')->nullable();
            $table->json('location')->nullable();
            $table->json('description')->nullable();
            $table->timestamps();

            $table->index(['conference_id', 'day', 'starts_at']);
        });

        Schema::create('monuments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->json('name');
            $table->json('description')->nullable();
            $table->string('image_path')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();

            $table->index(['conference_id', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('monuments');
        Schema::dropIfExists('programme_sessions');
        Schema::dropIfExists('committee_members');
        Schema::dropIfExists('committees');
        Schema::dropIfExists('topics');
        Schema::dropIfExists('fees');
        Schema::dropIfExists('conferences');
        Schema::dropIfExists('establishment_user');
        Schema::dropIfExists('establishments');
    }
};
