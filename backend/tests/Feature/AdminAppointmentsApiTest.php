<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Enums\AppointmentStatus;
use App\Models\AdminUser;
use App\Models\AdminRolePermission;
use App\Models\Appointment;
use App\Models\AppointmentActionLog;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminAppointmentsApiTest extends TestCase
{
    use DatabaseTransactions;

    public function test_admin_can_list_and_filter_appointments(): void
    {
        $this->actingAs($this->admin(), 'sanctum');
        Appointment::create(['fullName' => 'Synthetic One', 'phone' => '05551234567', 'preferredDate' => now()->toDateString(), 'preferredTime' => '09:00']);
        Appointment::create(['fullName' => 'Synthetic Two', 'phone' => '05551234568', 'preferredDate' => now()->toDateString(), 'preferredTime' => '10:00', 'status' => AppointmentStatus::CONFIRMED]);

        $this->getJson('/api/admin/appointments?status=PENDING')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('pagination.pageSize', 20)
            ->assertJsonPath('counts.PENDING', 1)
            ->assertJsonCount(1, 'appointments');
    }

    public function test_appointment_list_rejects_array_date_and_status_filters(): void
    {
        $this->actingAs($this->admin(), 'sanctum');

        $this->getJson('/api/admin/appointments?date%5B%5D=2026-11-20')->assertBadRequest();
        $this->getJson('/api/admin/appointments?status%5B%5D=PENDING')->assertBadRequest();
        $this->getJson('/api/admin/appointments?page%5B%5D=1')->assertBadRequest();
        $this->getJson('/api/admin/appointments?q%5B%5D=patient')->assertBadRequest();
    }

    public function test_appointment_export_rejects_array_filters(): void
    {
        $this->actingAs($this->admin(), 'sanctum');

        $this->getJson('/api/admin/appointments/export?status%5B%5D=PENDING')->assertBadRequest();
        $this->getJson('/api/admin/appointments/export?q%5B%5D=patient')->assertBadRequest();
    }

    public function test_appointment_creation_rejects_missing_origin(): void
    {
        $this->assertAppointmentCreationOriginRejected(['Host' => 'localhost']);
    }

    public function test_appointment_creation_rejects_non_string_name_without_creating_a_record(): void
    {
        $admin = $this->admin();
        $this->actingAs($admin, 'sanctum');
        $payload = [
            'fullName' => ['Synthetic', 'Patient'],
            'phone' => '05551234567',
            'preferredDate' => now('UTC')->addDay()->toDateString(),
            'preferredTime' => '10:00',
        ];

        $this->putJson('/api/admin/appointments', $payload, ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertBadRequest();

        $this->assertDatabaseMissing('Appointment', ['fullName' => 'Array', 'phone' => $payload['phone']]);
    }

    public function test_appointment_creation_rejects_different_origin_host(): void
    {
        $this->assertAppointmentCreationOriginRejected(['Origin' => 'http://evil.example', 'Host' => 'localhost']);
    }

    public function test_appointment_creation_rejects_different_origin_port(): void
    {
        $this->assertAppointmentCreationOriginRejected(['Origin' => 'http://localhost:8080', 'Host' => 'localhost']);
    }

    public function test_appointment_creation_rejects_different_origin_scheme(): void
    {
        $this->assertAppointmentCreationOriginRejected(['Origin' => 'https://localhost', 'Host' => 'localhost']);
    }

    public function test_patch_updates_appointment_and_writes_audit_log_atomically(): void
    {
        $admin = $this->admin();
        $appointment = Appointment::create(['fullName' => 'Synthetic Patient', 'phone' => '05551234567', 'preferredDate' => now()->toDateString(), 'preferredTime' => '10:00']);
        $this->actingAs($admin, 'sanctum');

        $this->patchJson('/api/admin/appointments', ['id' => $appointment->id, 'status' => 'CONFIRMED'], ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertOk()->assertJsonPath('success', true);

        $this->assertSame('CONFIRMED', $appointment->fresh()->status->value);
        $this->assertDatabaseHas('AppointmentActionLog', ['appointmentId' => $appointment->id, 'adminUserId' => $admin->id, 'action' => 'ADMIN_UPDATE']);
    }

    public function test_authorized_admin_can_archive_appointment_without_deleting_it(): void
    {
        $admin = $this->admin();
        $appointment = Appointment::create([
            'fullName' => 'Synthetic Archive Patient',
            'phone' => '05551234567',
            'preferredDate' => now()->toDateString(),
            'preferredTime' => '10:00',
        ]);
        $this->actingAs($admin, 'sanctum');

        $this->patchJson('/api/admin/appointments/'.$appointment->id.'/archive', [], [
            'Origin' => 'http://localhost',
            'Host' => 'localhost',
        ])->assertOk()->assertJsonPath('success', true)->assertJsonPath('id', $appointment->id);

        $this->assertDatabaseHas('Appointment', ['id' => $appointment->id]);
        $this->assertNotNull($appointment->fresh()->archivedAt);
        $this->assertDatabaseHas('AppointmentActionLog', [
            'appointmentId' => $appointment->id,
            'adminUserId' => $admin->id,
            'action' => 'ADMIN_ARCHIVE',
        ]);
    }

    public function test_admin_without_archive_permission_cannot_archive_appointment(): void
    {
        $admin = AdminUser::create([
            'name' => 'Synthetic Limited Admin',
            'email' => uniqid('appointment-archive-', true).'@example.invalid',
            'passwordHash' => Hash::make('synthetic-password-123'),
            'role' => AdminRole::ADMIN,
            'isActive' => true,
        ]);
        AdminRolePermission::create(['role' => AdminRole::ADMIN->value, 'permissions' => ['appointments.archive' => false]]);
        $appointment = Appointment::create([
            'fullName' => 'Synthetic Protected Patient',
            'phone' => '05551234567',
            'preferredDate' => now()->toDateString(),
            'preferredTime' => '10:00',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/admin/appointments/'.$appointment->id.'/archive', [], [
                'Origin' => 'http://localhost',
                'Host' => 'localhost',
            ])->assertForbidden();

        $this->assertNull($appointment->fresh()->archivedAt);
    }

    public function test_archived_appointment_can_be_restored(): void
    {
        $admin = $this->admin();
        $appointment = Appointment::create([
            'fullName' => 'Synthetic Restore Patient',
            'phone' => '05551234567',
            'preferredDate' => now()->toDateString(),
            'preferredTime' => '10:00',
            'archivedAt' => now(),
        ]);
        $this->actingAs($admin, 'sanctum');

        $this->postJson('/api/admin/appointments', ['id' => $appointment->id], [
            'Origin' => 'http://localhost',
            'Host' => 'localhost',
        ])->assertOk()->assertJsonPath('success', true);

        $this->assertDatabaseHas('Appointment', ['id' => $appointment->id]);
        $this->assertNull($appointment->fresh()->archivedAt);
    }

    public function test_archiving_missing_or_already_archived_appointment_returns_not_found(): void
    {
        $admin = $this->admin();
        $appointment = Appointment::create([
            'fullName' => 'Synthetic Existing Archived Patient',
            'phone' => '05551234567',
            'preferredDate' => now()->toDateString(),
            'preferredTime' => '10:00',
            'archivedAt' => now(),
        ]);
        $this->actingAs($admin, 'sanctum');
        $headers = ['Origin' => 'http://localhost', 'Host' => 'localhost'];

        $this->patchJson('/api/admin/appointments/'.$appointment->id.'/archive', [], $headers)->assertNotFound();
        $this->patchJson('/api/admin/appointments/missing-appointment-id/archive', [], $headers)->assertNotFound();
    }

    public function test_legacy_appointments_path_keeps_admin_list_update_and_delete_contract(): void
    {
        $admin = $this->admin();
        $appointment = Appointment::create([
            'fullName' => 'Synthetic Legacy Patient',
            'phone' => '05551234567',
            'preferredDate' => now()->toDateString(),
            'preferredTime' => '10:00',
        ]);
        $headers = ['Origin' => 'http://localhost', 'Host' => 'localhost'];
        $this->actingAs($admin, 'sanctum');

        $this->getJson('/api/appointments')->assertOk()->assertJsonPath('success', true);
        $this->patchJson('/api/appointments', [
            'id' => $appointment->id,
            'status' => 'CONFIRMED',
        ], $headers)->assertOk()->assertJsonPath('success', true);
        $this->deleteJson('/api/appointments?id='.$appointment->id, [], $headers)
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('Appointment', ['id' => $appointment->id]);
        $this->assertDatabaseHas('AppointmentActionLog', [
            'adminUserId' => $admin->id,
            'action' => 'ADMIN_DELETE',
        ]);
    }

    private function admin(): AdminUser
    {
        return AdminUser::create(['name' => 'Synthetic Admin', 'email' => uniqid('admin-', true).'@example.invalid', 'passwordHash' => Hash::make('synthetic-password-123'), 'role' => AdminRole::SUPER_ADMIN, 'isActive' => true]);
    }

    private function assertAppointmentCreationOriginRejected(array $headers): void
    {
        $this->actingAs($this->admin(), 'sanctum');
        $this->putJson('/api/admin/appointments', [
            'fullName' => 'Synthetic Origin Appointment',
            'phone' => '05551234567',
            'preferredDate' => now('UTC')->addDay()->toDateString(),
            'preferredTime' => '10:00',
        ], $headers)->assertForbidden();
    }
}
