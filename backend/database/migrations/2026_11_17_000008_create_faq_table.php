<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('FAQ', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->primary();
            $table->string('question', 500);
            $table->longText('answer');
            $table->integer('sortOrder')->default(0);
            $table->boolean('isPublished')->default(true);
            $table->dateTime('createdAt', 3)->useCurrent();
            $table->dateTime('updatedAt', 3);
            $table->index(['isPublished', 'sortOrder'], 'faq_ispublished_sortorder_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('FAQ');
    }
};
