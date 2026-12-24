<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Everything a real conference needs around its call for papers: the team,
 * paper rules, revisions, copyright, registration, certificates and emails.
 *
 * New unique indexes are created before the ones they replace are dropped:
 * MySQL refuses to drop an index a foreign key still relies on.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('affiliation')->nullable();
            // Comma-separated subjects, used to suggest reviewers.
            $table->string('expertise', 500)->nullable();
        });

        Schema::table('conferences', function (Blueprint $table) {
            // Paper rules.
            $table->date('abstract_deadline')->nullable();
            $table->unsignedSmallInteger('min_pages')->nullable();
            $table->unsignedSmallInteger('max_pages')->nullable();
            $table->json('guidelines')->nullable();
            $table->string('template_path')->nullable();
            $table->string('template_name')->nullable();

            // Copyright.
            $table->boolean('copyright_required')->default(false);
            $table->string('copyright_publisher')->nullable();
            $table->string('copyright_title')->nullable();
            $table->string('copyright_record')->nullable();
            $table->string('copyright_form_path')->nullable();
            $table->string('copyright_form_name')->nullable();

            // Registration and fee rules. Amounts are whole units, as in "fees".
            $table->boolean('registration_open')->default(false);
            $table->date('registration_closes_on')->nullable();
            $table->json('registration_note')->nullable();
            $table->boolean('offers_online')->default(false);
            $table->date('early_until')->nullable();
            $table->string('second_currency', 3)->nullable();
            $table->string('member_organisation')->nullable();
            $table->unsignedTinyInteger('member_discount')->nullable();
            $table->unsignedInteger('in_person_extra')->nullable();
            $table->unsignedInteger('second_in_person_extra')->nullable();

            // Certificates.
            $table->string('signatory_name')->nullable();
            $table->string('signatory_role')->nullable();
            $table->string('signature_path')->nullable();
        });

        Schema::table('fees', function (Blueprint $table) {
            // "amount" is the early price once an early date is set.
            $table->unsignedInteger('late_amount')->nullable();
            $table->unsignedInteger('second_amount')->nullable();
            $table->unsignedInteger('second_late_amount')->nullable();
        });

        // Someone can both organise a conference and review for it.
        Schema::table('conference_user', function (Blueprint $table) {
            $table->unique(['conference_id', 'user_id', 'role']);
            $table->dropUnique(['conference_id', 'user_id']);
        });

        Schema::table('conference_invitations', function (Blueprint $table) {
            $table->string('name')->nullable();
            $table->string('expertise', 500)->nullable();
            $table->timestamp('declined_at')->nullable();
            $table->string('decline_reason', 500)->nullable();
            $table->unique(['conference_id', 'email', 'role']);
            $table->dropUnique(['conference_id', 'email']);
        });

        Schema::create('speakers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('affiliation')->nullable();
            $table->string('country')->nullable();
            $table->json('talk_title')->nullable();
            $table->json('bio')->nullable();
            $table->string('image_path')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
            $table->index(['conference_id', 'position']);
        });

        Schema::create('partners', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('kind');
            $table->string('website')->nullable();
            $table->string('image_path')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
            $table->index(['conference_id', 'position']);
        });

        Schema::create('special_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->json('title');
            $table->json('description')->nullable();
            $table->string('chair')->nullable();
            $table->string('chair_affiliation')->nullable();
            $table->string('contact_email')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
            $table->index(['conference_id', 'position']);
        });

        Schema::table('submissions', function (Blueprint $table) {
            // Empty while only the abstract has been registered.
            $table->string('file_path')->nullable()->change();
            $table->unsignedSmallInteger('pages')->nullable();
            $table->unsignedSmallInteger('final_pages')->nullable();
            $table->foreignId('special_session_id')->nullable()->constrained()->nullOnDelete();
            $table->string('presentation')->nullable();
            $table->timestamp('originality_accepted_at')->nullable();
            $table->json('tags')->nullable();
            // Goes up each time a revised paper is received.
            $table->unsignedTinyInteger('round')->default(1);
            $table->unsignedTinyInteger('final_reminders')->default(0);

            $table->string('copyright_status')->nullable();
            $table->string('copyright_path')->nullable();
            $table->string('copyright_note', 1000)->nullable();
            $table->timestamp('copyright_submitted_at')->nullable();

            $table->foreignId('programme_session_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedSmallInteger('session_position')->default(0);
        });

        Schema::create('submission_annexes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('path');
            $table->unsignedInteger('size');
            $table->timestamps();
        });

        Schema::create('revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('round');
            $table->string('kind');
            $table->text('message')->nullable();
            $table->date('due_on');
            $table->unsignedTinyInteger('reminders')->default(0);
            // The version that was reviewed, kept once it is replaced.
            $table->string('previous_file_path')->nullable();
            $table->text('response')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamps();
            $table->unique(['submission_id', 'round']);
        });

        Schema::table('reviews', function (Blueprint $table) {
            // The overall score is now the average of the criteria.
            $table->decimal('score', 3, 1)->nullable()->change();
            $table->unsignedTinyInteger('round')->default(1);
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->json('criteria')->nullable();
            $table->unsignedTinyInteger('confidence')->nullable();
            $table->unsignedTinyInteger('reminders')->default(0);
            $table->timestamp('declined_at')->nullable();
            $table->string('decline_reason', 500)->nullable();
            $table->unique(['submission_id', 'user_id', 'round']);
            $table->dropUnique(['submission_id', 'user_id']);
        });

        Schema::create('registrations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('submission_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedInteger('number');
            $table->string('name');
            $table->string('affiliation')->nullable();
            $table->string('country')->nullable();
            $table->string('category');
            $table->string('attendance');
            $table->boolean('member')->default(false);
            $table->string('student_proof_path')->nullable();
            $table->string('member_proof_path')->nullable();
            // The quote as it stood on the day of registration.
            $table->string('currency', 3);
            $table->unsignedInteger('base_amount');
            $table->unsignedInteger('discount_amount')->default(0);
            $table->unsignedInteger('extra_amount')->default(0);
            $table->unsignedInteger('total_amount');
            $table->string('status');
            $table->string('message', 1000)->nullable();
            $table->string('locale', 5);
            $table->timestamp('attended_at')->nullable();
            $table->timestamps();
            $table->unique(['conference_id', 'number']);
            $table->index(['conference_id', 'status']);
        });

        Schema::create('certificates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->string('type');
            $table->string('name');
            $table->string('email');
            $table->foreignId('submission_id')->nullable()->constrained()->nullOnDelete();
            // Copied, so a certificate still says what it said when issued.
            $table->string('paper_title')->nullable();
            // Printed in the QR code; knowing it is what opens the certificate.
            $table->string('code', 32)->unique();
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();
            $table->index(['conference_id', 'type', 'email']);
        });

        Schema::create('email_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('subject');
            $table->text('body');
            $table->timestamps();
        });

        Schema::create('bulk_emails', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conference_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('audience');
            $table->string('subject');
            $table->text('body');
            $table->unsignedInteger('recipients');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['bulk_emails', 'email_templates', 'certificates', 'registrations', 'revisions', 'submission_annexes'] as $table) {
            Schema::dropIfExists($table);
        }

        Schema::table('reviews', function (Blueprint $table) {
            $table->unique(['submission_id', 'user_id']);
            $table->dropUnique(['submission_id', 'user_id', 'round']);
            $table->dropConstrainedForeignId('assigned_by');
            $table->dropColumn(['round', 'criteria', 'confidence', 'reminders', 'declined_at', 'decline_reason']);
        });

        Schema::table('submissions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('special_session_id');
            $table->dropConstrainedForeignId('programme_session_id');
            $table->dropColumn([
                'pages', 'final_pages', 'presentation', 'originality_accepted_at', 'tags', 'round', 'final_reminders',
                'copyright_status', 'copyright_path', 'copyright_note', 'copyright_submitted_at', 'session_position',
            ]);
        });

        foreach (['special_sessions', 'partners', 'speakers'] as $table) {
            Schema::dropIfExists($table);
        }

        Schema::table('conference_invitations', function (Blueprint $table) {
            $table->unique(['conference_id', 'email']);
            $table->dropUnique(['conference_id', 'email', 'role']);
            $table->dropColumn(['name', 'expertise', 'declined_at', 'decline_reason']);
        });

        Schema::table('conference_user', function (Blueprint $table) {
            $table->unique(['conference_id', 'user_id']);
            $table->dropUnique(['conference_id', 'user_id', 'role']);
        });

        Schema::table('fees', fn (Blueprint $table) => $table->dropColumn(['late_amount', 'second_amount', 'second_late_amount']));

        Schema::table('conferences', fn (Blueprint $table) => $table->dropColumn([
            'abstract_deadline', 'min_pages', 'max_pages', 'guidelines', 'template_path', 'template_name',
            'copyright_required', 'copyright_publisher', 'copyright_title', 'copyright_record', 'copyright_form_path', 'copyright_form_name',
            'registration_open', 'registration_closes_on', 'registration_note', 'offers_online', 'early_until',
            'second_currency', 'member_organisation', 'member_discount', 'in_person_extra', 'second_in_person_extra',
            'signatory_name', 'signatory_role', 'signature_path',
        ]));

        Schema::table('users', fn (Blueprint $table) => $table->dropColumn(['affiliation', 'expertise']));
    }
};
