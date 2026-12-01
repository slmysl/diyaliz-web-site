<?php

use App\Enums\AdminRole;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('AdminUser', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->primary();
            $table->text('name');
            $table->string('email', 320)->collation('utf8mb4_0900_bin')->unique('adminuser_email_unique');
            $table->string('passwordHash', 255);
            $table->enum('role', array_column(AdminRole::cases(), 'value'))->default(AdminRole::ADMIN->value);
            $table->boolean('isActive')->default(true);
            $table->dateTime('lastLoginAt', 3)->nullable();
            $table->dateTime('createdAt', 3)->useCurrent();
            $table->dateTime('updatedAt', 3);
            $table->index(['role', 'isActive'], 'adminuser_role_isactive_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('AdminUser');
    }
};
