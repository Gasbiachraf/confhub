<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('conferences', function (Blueprint $table) {
            $table->string('review_mode')->default('single_blind')->after('contact_email');
        });

        // Roles a user holds on one conference (reviewer today, chair later).
        Schema::create('conference_user', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('role');
            $table->timestamps();

            $table->unique(['conference_id', 'user_id']);
        });

        // Only a hash of the token is stored; the link in the email is the secret.
        Schema::create('conference_invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->foreignId('invited_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('email');
            $table->string('role');
            $table->string('token_hash', 64)->unique();
            $table->timestamp('accepted_at')->nullable();
            $table->timestamps();

            $table->unique(['conference_id', 'email']);
        });

        Schema::create('submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('topic_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('number');
            $table->string('title');
            $table->text('abstract');
            $table->string('keywords')->nullable();
            $table->json('authors');
            $table->string('status');
            $table->string('locale', 5);
            $table->string('file_path');
            $table->string('final_file_path')->nullable();
            $table->timestamp('final_submitted_at')->nullable();
            $table->text('decision_message')->nullable();
            $table->timestamp('decided_at')->nullable();
            $table->timestamps();

            $table->unique(['conference_id', 'number']);
            $table->index(['conference_id', 'status']);
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('due_on');
            $table->unsignedTinyInteger('score')->nullable();
            $table->string('recommendation')->nullable();
            $table->text('comments')->nullable();
            $table->text('confidential_comments')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamps();

            $table->unique(['submission_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('submissions');
        Schema::dropIfExists('conference_invitations');
        Schema::dropIfExists('conference_user');

        Schema::table('conferences', function (Blueprint $table) {
            $table->dropColumn('review_mode');
        });
    }
};
