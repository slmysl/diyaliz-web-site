<?php

use App\Enums\BlogPostStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('BlogPost', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->primary();
            $table->text('title');
            $table->string('slug', 191)->collation('utf8mb4_0900_bin')->unique('blogpost_slug_unique');
            $table->string('excerpt', 500)->nullable();
            $table->longText('content');
            $table->text('coverImage')->nullable();
            $table->enum('status', array_column(BlogPostStatus::cases(), 'value'))->default(BlogPostStatus::DRAFT->value);
            $table->dateTime('publishedAt', 3)->nullable();
            $table->dateTime('createdAt', 3)->useCurrent();
            $table->dateTime('updatedAt', 3);
            $table->string('metaDescription', 160)->nullable();
            $table->index(['status', 'publishedAt'], 'blogpost_status_publishedat_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('BlogPost');
    }
};
