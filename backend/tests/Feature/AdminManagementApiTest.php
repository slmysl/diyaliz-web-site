<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminRolePermission;
use App\Models\AdminUser;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminManagementApiTest extends TestCase
{
    use DatabaseTransactions;

    public function test_admin_listing_is_available_to_admin_role_but_not_editor(): void
    {
        $this->actingAs($this->admin(AdminRole::ADMIN), 'sanctum');
        $this->getJson('/api/admin/users')->assertOk()->assertJsonPath('success', true);
        $this->actingAs($this->admin(AdminRole::EDITOR), 'sanctum');
        $this->getJson('/api/admin/users')->assertForbidden();
    }

    public function test_super_admin_can_create_admin_and_response_does_not_expose_hash(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $response = $this->postJson('/api/admin/users', [
            'name' => 'Synthetic Editor', 'email' => 'synthetic-editor@example.invalid',
            'password' => 'synthetic-password-123', 'role' => 'EDITOR',
        ], $this->originHeaders())->assertCreated()->assertJsonPath('admin.role', 'EDITOR');
        $this->assertArrayNotHasKey('passwordHash', $response->json('admin'));
        $record = AdminUser::where('email', 'synthetic-editor@example.invalid')->firstOrFail();
        $this->assertTrue(Hash::check('synthetic-password-123', $record->passwordHash));
    }

    public function test_admin_creation_rejects_non_string_name_without_creating_a_record(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $email = uniqid('invalid-admin-name-', true).'@example.invalid';

        $this->postJson('/api/admin/users', [
            'name' => ['Synthetic', 'Name'],
            'email' => $email,
            'password' => 'synthetic-password-123',
            'role' => 'EDITOR',
        ], $this->originHeaders())->assertBadRequest();

        $this->assertDatabaseMissing('AdminUser', ['email' => $email]);
    }

    public function test_admin_creation_ignores_unrecognized_privilege_fields(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $email = uniqid('safe-admin-fields-', true).'@example.invalid';

        $this->postJson('/api/admin/users', [
            'name' => 'Synthetic Safe Editor',
            'email' => $email,
            'password' => 'synthetic-password-123',
            'role' => 'EDITOR',
            'isActive' => false,
            'passwordHash' => 'untrusted-placeholder',
            'lastLoginAt' => '2000-01-01T00:00:00Z',
        ], $this->originHeaders())->assertCreated();

        $record = AdminUser::where('email', $email)->firstOrFail();
        $this->assertTrue($record->isActive);
        $this->assertTrue(Hash::check('synthetic-password-123', $record->passwordHash));
        $this->assertNull($record->lastLoginAt);
    }

    public function test_admin_creation_rejects_missing_origin(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');

        $this->postJson('/api/admin/users', [
            'name' => 'Synthetic Origin Test',
            'email' => uniqid('synthetic-origin-', true).'@example.invalid',
            'password' => 'Synthetic-password-123',
            'role' => 'EDITOR',
        ])->assertForbidden();
    }

    public function test_admin_creation_rejects_different_origin_port(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');

        $this->postJson('/api/admin/users', [
            'name' => 'Synthetic Origin Test',
            'email' => uniqid('synthetic-origin-', true).'@example.invalid',
            'password' => 'Synthetic-password-123',
            'role' => 'EDITOR',
        ], ['Origin' => 'http://localhost:8080', 'Host' => 'localhost'])->assertForbidden();
    }

    public function test_admin_creation_rejects_different_origin_scheme(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');

        $this->postJson('/api/admin/users', [
            'name' => 'Synthetic Origin Test',
            'email' => uniqid('synthetic-origin-', true).'@example.invalid',
            'password' => 'Synthetic-password-123',
            'role' => 'EDITOR',
        ], ['Origin' => 'https://localhost', 'Host' => 'localhost'])->assertForbidden();
    }

    public function test_last_active_super_admin_and_self_protection_are_enforced(): void
    {
        $admin = $this->admin(AdminRole::SUPER_ADMIN);
        $this->actingAs($admin, 'sanctum');
        $this->patchJson('/api/admin/users/'.$admin->id, ['role' => 'ADMIN'], $this->originHeaders())->assertBadRequest();
        $this->patchJson('/api/admin/users/'.$admin->id, ['isActive' => false], $this->originHeaders())->assertBadRequest();
        $this->deleteJson('/api/admin/users/'.$admin->id, [], $this->originHeaders())->assertForbidden();
        $this->assertSame(AdminRole::SUPER_ADMIN, $admin->fresh()->role);
        $this->assertTrue($admin->fresh()->isActive);
    }

    public function test_role_permissions_are_normalized_and_persisted_by_super_admin_only(): void
    {
        $this->getJson('/api/admin/role-permissions')->assertUnauthorized();
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $response = $this->putJson('/api/admin/role-permissions', [
            'role' => 'EDITOR',
            'permissions' => ['appointments.view' => true, 'not-a-real-permission' => true],
        ], $this->originHeaders())->assertOk();
        $payload = $response->json('permissions');
        $this->assertTrue($payload['appointments.view']);
        $this->assertArrayNotHasKey('not-a-real-permission', $payload);
        $stored = AdminRolePermission::where('role', 'EDITOR')->firstOrFail();
        $this->assertTrue($stored->permissions['appointments.view']);
        $this->assertFalse($stored->permissions['blog.delete']);
    }

    public function test_role_permission_update_rejects_missing_origin(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $this->putJson('/api/admin/role-permissions', [
            'role' => 'EDITOR',
            'permissions' => ['appointments.view' => true],
        ])->assertForbidden();
    }
    public function test_role_permission_update_rejects_different_origin_port(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $this->putJson('/api/admin/role-permissions', [
            'role' => 'EDITOR',
            'permissions' => ['appointments.view' => true],
        ], ['Origin' => 'http://localhost:8080', 'Host' => 'localhost'])->assertForbidden();
    }
    public function test_role_permission_update_rejects_different_origin_scheme(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $this->putJson('/api/admin/role-permissions', [
            'role' => 'EDITOR',
            'permissions' => ['appointments.view' => true],
        ], ['Origin' => 'https://localhost', 'Host' => 'localhost'])->assertForbidden();
    }    private function admin(AdminRole $role): AdminUser
    {
        return AdminUser::create(['name' => 'Synthetic Admin', 'email' => uniqid('admin-', true).'@example.invalid', 'passwordHash' => Hash::make('synthetic-password-123'), 'role' => $role, 'isActive' => true]);
    }

    private function originHeaders(): array { return ['Origin' => 'http://localhost', 'Host' => 'localhost']; }
}
