<?php

namespace App\Services\Api;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use Illuminate\Support\Facades\DB;

final class AppointmentService
{
    /** @param array<string, mixed> $data */
    public function createPublic(array $data): Appointment
    {
        return Appointment::query()->create([
            'fullName' => $data['fullName'],
            'phone' => $data['phone'],
            'email' => $data['email'] ?? null,
            'preferredDate' => $data['preferredDate'],
            'preferredTime' => $data['preferredTime'],
            'message' => $data['message'] ?? null,
            'status' => AppointmentStatus::PENDING,
        ]);
    }

    /** @param array<string, mixed> $data */
    public function createByAdmin(array $data, string $adminUserId): Appointment
    {
        return DB::transaction(function () use ($data, $adminUserId): Appointment {
            $appointment = Appointment::query()->create($data);
            $appointment->actionLogs()->create([
                'adminUserId' => $adminUserId,
                'action' => 'ADMIN_CREATE',
                'details' => 'Randevu yönetici tarafından oluşturuldu.',
            ]);

            return $appointment;
        });
    }
}
