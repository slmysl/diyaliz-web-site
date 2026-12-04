<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('Diagram', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->primary();
            $table->string('slug', 40)->unique('diagram_slug_unique');
            $table->string('title', 120);
            $table->string('orientation', 12);
            $table->json('root');
            $table->dateTime('updatedAt', 3);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('Diagram');
    }
};
