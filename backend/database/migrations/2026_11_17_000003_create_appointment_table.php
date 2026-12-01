<?php

use App\Enums\AppointmentStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('Appointment', function (Blueprint $table): void {
            $table->charset = 'utf8mb4';
            $table->collation = 'utf8mb4_unicode_ci';
            $table->string('id', 30)->collation('utf8mb4_0900_bin')->primary();
            $table->text('fullName');
            $table->string('phone', 25);
            $table->string('email', 320)->nullable();
            $table->date('preferredDate');
            $table->string('preferredTime', 5);
            $table->string('message', 1000)->nullable();
            $table->enum('status', array_column(AppointmentStatus::cases(), 'value'))->default(AppointmentStatus::PENDING->value);
            $table->dateTime('archivedAt', 3)->nullable();
            $table->string('adminNote', 1000)->nullable();
            $table->dateTime('createdAt', 3)->useCurrent();
            $table->dateTime('updatedAt', 3);
            $table->index(['archivedAt', 'createdAt'], 'appointment_archivedat_createdat_index');
            $table->index(['preferredDate', 'preferredTime'], 'appointment_preferreddate_preferredtime_index');
            $table->index(['status', 'createdAt'], 'appointment_status_createdat_index');
            $table->index('phone', 'appointment_phone_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('Appointment');
    }
};
