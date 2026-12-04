<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('Page', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->primary();
            $table->string('slug', 40)->unique('page_slug_unique');
            $table->string('title', 120);
            $table->string('intro', 500)->nullable();
            $table->longText('bodyHtml');
            $table->string('imageUrl', 500)->nullable();
            $table->dateTime('updatedAt', 3);
        });

        Schema::create('Center', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->primary();
            $table->string('name', 120);
            $table->string('description', 500);
            $table->string('linkUrl', 500)->nullable();
            $table->integer('sortOrder');
            $table->dateTime('createdAt', 3);
            $table->dateTime('updatedAt', 3);
            $table->index('sortOrder', 'center_sortorder_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('Center');
        Schema::dropIfExists('Page');
    }
};
