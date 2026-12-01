<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('AppointmentActionLog', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->primary();
            $table->string('appointmentId', 30)->collation('utf8mb4_0900_bin')->nullable();
            $table->string('adminUserId', 30)->collation('utf8mb4_0900_bin')->nullable();
            $table->string('action', 100);
            $table->string('details', 1000)->nullable();
            $table->dateTime('createdAt', 3)->useCurrent();
            $table->index(['appointmentId', 'createdAt'], 'appointmentactionlog_appointmentid_createdat_index');
            $table->index(['adminUserId', 'createdAt'], 'appointmentactionlog_adminuserid_createdat_index');
            $table->foreign('appointmentId', 'appointmentactionlog_appointmentid_foreign')
                ->references('id')->on('Appointment')->nullOnDelete();
            $table->foreign('adminUserId', 'appointmentactionlog_adminuserid_foreign')
                ->references('id')->on('AdminUser')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('AppointmentActionLog');
    }
};
