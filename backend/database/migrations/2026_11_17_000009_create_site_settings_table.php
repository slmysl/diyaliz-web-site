<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('SiteSettings', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->default('main')->primary();
            $table->string('siteName', 255)->default('Afyon Can Diyaliz');
            $table->text('phone')->nullable();
            $table->text('email')->nullable();
            $table->string('address', 1000)->nullable();
            $table->text('mapUrl')->nullable();
            $table->text('workingHours')->nullable();
            $table->dateTime('updatedAt', 3);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('SiteSettings');
    }
};
