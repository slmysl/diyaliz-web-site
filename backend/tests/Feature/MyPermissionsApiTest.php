<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminRolePermission;
use App\Models\AdminUser;
use App\Services\Api\AdminPermissionService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MyPermissionsApiTest extends TestCase
{
    use DatabaseTransactions;

    public function test_permission_snapshot_is_available_to_the_authenticated_admin(): void
    {
        $admin = AdminUser::create([
            'name' => 'Synthetic Permission Admin',
            'email' => 'permission-admin@example.invalid',
            'passwordHash' => Hash::make('synthetic-permission-password'),
            'role' => AdminRole::ADMIN,
            'isActive' => true,
        ]);
        AdminRolePermission::create(['role' => 'ADMIN', 'permissions' => ['appointments.view' => true, 'blog.publish' => false]]);
        $this->postJson('http://127.0.0.1:8000/api/admin/login', ['email' => $admin->email, 'password' => 'synthetic-permission-password'], [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Origin' => 'http://localhost:3000',
            'Referer' => 'http://localhost:3000/admin/giris',
        ])->assertOk();

        $response = $this->getJson('/api/admin/my-permissions')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('role', 'ADMIN');

        $permissions = $response->json('permissions');
        $this->assertTrue($permissions['appointments.view']);
        $this->assertFalse($permissions['blog.publish']);
        $this->assertCount(count(AdminPermissionService::PERMISSIONS), $permissions);
    }

    public function test_permission_snapshot_requires_an_authenticated_admin(): void
    {
        $this->getJson('/api/admin/my-permissions')->assertUnauthorized();
    }

    public function test_permission_snapshot_grants_all_known_permissions_to_super_admin(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');

        $response = $this->getJson('/api/admin/my-permissions')->assertOk();

        foreach (AdminPermissionService::PERMISSIONS as $permission) {
            $this->assertTrue($response->json('permissions')[$permission]);
        }
    }

    public function test_permission_snapshot_rejects_an_inactive_admin(): void
    {
        $admin = $this->admin(AdminRole::ADMIN);
        AdminRolePermission::create(['role' => 'ADMIN', 'permissions' => []]);
        $admin->forceFill(['isActive' => false])->save();
        $this->actingAs($admin, 'sanctum');

        $this->getJson('/api/admin/my-permissions')->assertUnauthorized();
    }

    private function admin(AdminRole $role): AdminUser
    {
        return AdminUser::create([
            'name' => 'Synthetic Permission Admin',
            'email' => uniqid('permission-admin-', true).'@example.invalid',
            'passwordHash' => Hash::make('synthetic-permission-password'),
            'role' => $role,
            'isActive' => true,
        ]);
    }
}
