<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('SiteSettings', function (Blueprint $table): void {
            $table->string('city', 80)->nullable();
            $table->string('logoUrl', 500)->nullable();
            $table->string('heroImageUrl', 500)->nullable();
            $table->string('faviconUrl', 500)->nullable();
            $table->string('brandColor', 7)->nullable();
            $table->string('seoDescription', 300)->nullable();
            $table->string('heroEyebrow', 120)->nullable();
            $table->string('heroTitle', 160)->nullable();
            $table->string('heroText', 500)->nullable();
            $table->json('features')->nullable();
            $table->string('centersIntro', 500)->nullable();
        });

        // Yalnızca varsayılan değişir; mevcut satırlar etkilenmez.
        Schema::table('SiteSettings', function (Blueprint $table): void {
            $table->string('siteName', 255)->default('Diyaliz Merkezi')->change();
        });
    }

    public function down(): void
    {
        Schema::table('SiteSettings', function (Blueprint $table): void {
            $table->string('siteName', 255)->default('Afyon Can Diyaliz')->change();
        });

        Schema::table('SiteSettings', function (Blueprint $table): void {
            $table->dropColumn([
                'city', 'logoUrl', 'heroImageUrl', 'faviconUrl', 'brandColor', 'seoDescription',
                'heroEyebrow', 'heroTitle', 'heroText', 'features', 'centersIntro',
            ]);
        });
    }
};
