<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('verification_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('artwork_id')->nullable()->constrained()->nullOnDelete();
            $table->string('submitted_artwork_id')->index();
            $table->char('submitted_hash', 64);
            $table->char('blockchain_hash', 64)->nullable();
            $table->string('result', 16)->index();
            $table->timestamp('verified_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('verification_logs');
    }
};
