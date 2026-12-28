<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('programme_sessions', function (Blueprint $table) {
            // When and where a special session takes place; it can have several slots.
            $table->foreignId('special_session_id')->nullable()->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('programme_sessions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('special_session_id');
        });
    }
};
