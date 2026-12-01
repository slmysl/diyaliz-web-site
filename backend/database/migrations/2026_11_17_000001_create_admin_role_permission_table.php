<?php

use App\Enums\AdminRole;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('AdminRolePermission', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->primary();
            $table->enum('role', array_column(AdminRole::cases(), 'value'))->collation('utf8mb4_0900_bin')->unique('adminrolepermission_role_unique');
            $table->json('permissions');
            $table->dateTime('updatedAt', 3);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('AdminRolePermission');
    }
};
