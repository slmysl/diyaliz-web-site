<?php

namespace Tests\Feature;

use App\Models\AdminRolePermission;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class GrantNewContentPermissionsMigrationTest extends TestCase
{
    use DatabaseTransactions;

    public function test_grants_missing_keys_to_site_settings_editors_only(): void
    {
        AdminRolePermission::query()->delete();
        AdminRolePermission::create(['role' => 'ADMIN', 'permissions' => ['site-settings.edit' => true, 'centers.delete' => false]]);
        AdminRolePermission::create(['role' => 'EDITOR', 'permissions' => ['site-settings.view' => true]]);

        (require base_path('database/migrations/2026_12_04_000005_grant_new_content_permissions.php'))->up();

        $admin = AdminRolePermission::where('role', 'ADMIN')->first()->permissions;
        $this->assertTrue($admin['pages.edit']);
        $this->assertTrue($admin['site-settings.upload']);
        $this->assertFalse($admin['centers.delete']);
        $this->assertSame(['site-settings.view' => true], AdminRolePermission::where('role', 'EDITOR')->first()->permissions);
    }
}
