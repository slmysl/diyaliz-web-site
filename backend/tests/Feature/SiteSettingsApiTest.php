<?php
namespace Tests\Feature;
use App\Support\SiteDefaults;
use App\Enums\AdminRole;
use App\Models\AdminRolePermission;
use App\Models\AdminUser;
use App\Models\SiteSettings;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;
class SiteSettingsApiTest extends TestCase
{
    use DatabaseTransactions;
    public function test_site_settings_update_requires_authentication(): void
    {
        $this->putJson('/api/admin/site-settings', ['siteName' => 'Synthetic Clinic'])
            ->assertUnauthorized();
    }
    public function test_admin_without_edit_permission_cannot_update_site_settings(): void
    {
        $admin = $this->admin(AdminRole::ADMIN);
        AdminRolePermission::create([
            'role' => 'ADMIN',
            'permissions' => ['site-settings.view' => true, 'site-settings.edit' => false],
        ]);
        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/site-settings', ['siteName' => 'Synthetic Clinic'], [
                'Origin' => 'http://localhost',
                'Host' => 'localhost',
            ])
            ->assertForbidden();
    }
    public function test_super_admin_can_update_site_settings(): void
    {
        $admin = $this->admin(AdminRole::SUPER_ADMIN);
        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/site-settings', [
                'siteName' => 'Synthetic Updated Clinic',
                'phone' => '0000000000',
                'email' => 'updated@example.invalid',
                'address' => 'Synthetic updated address',
                'mapUrl' => 'https://example.invalid/map',
                'workingHours' => 'Weekdays 09:00-17:00',
            ], [
                'Origin' => 'http://localhost',
                'Host' => 'localhost',
            ])
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('settings.siteName', 'Synthetic Updated Clinic')
            ->assertJsonPath('settings.email', 'updated@example.invalid');
        $this->assertDatabaseHas('SiteSettings', [
            'id' => 'main',
            'siteName' => 'Synthetic Updated Clinic',
            'email' => 'updated@example.invalid',
        ]);
    }
    public function test_site_settings_update_rejects_missing_origin(): void
    {
        $this->assertSiteSettingsOriginRejected(['Host' => 'localhost']);
    }
    public function test_site_settings_update_rejects_different_origin_host(): void
    {
        $this->assertSiteSettingsOriginRejected(['Origin' => 'http://evil.example', 'Host' => 'localhost']);
    }
    public function test_site_settings_update_rejects_different_origin_port(): void
    {
        $this->assertSiteSettingsOriginRejected(['Origin' => 'http://localhost:8080', 'Host' => 'localhost']);
    }
    public function test_site_settings_update_rejects_different_origin_scheme(): void
    {
        $this->assertSiteSettingsOriginRejected(['Origin' => 'https://localhost', 'Host' => 'localhost']);
    }
    public function test_site_settings_update_rejects_invalid_values(): void
    {
        $admin = $this->admin(AdminRole::SUPER_ADMIN);
        $this->actingAs($admin, 'sanctum');
        $headers = ['Origin' => 'http://localhost', 'Host' => 'localhost'];
        $this->putJson('/api/admin/site-settings', [
            'siteName' => 'Synthetic Clinic',
            'email' => 'not-an-email',
        ], $headers)->assertBadRequest();
        $this->putJson('/api/admin/site-settings', [
            'siteName' => 'Synthetic Clinic',
            'mapUrl' => 'not-a-url',
        ], $headers)->assertBadRequest();
        $this->putJson('/api/admin/site-settings', [
            'siteName' => '',
        ], $headers)->assertBadRequest();
        $this->putJson('/api/admin/site-settings', [
            'siteName' => str_repeat('A', 151),
        ], $headers)->assertBadRequest();
    }

    public function test_site_settings_rejects_non_http_map_url_scheme(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum')
            ->putJson('/api/admin/site-settings', [
                'siteName' => 'Synthetic Clinic',
                'mapUrl' => 'javascript:alert(1)',
            ], ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertBadRequest();
    }
    public function test_admin_without_view_permission_cannot_view_site_settings(): void
    {
        $admin = $this->admin(AdminRole::ADMIN);
        AdminRolePermission::create([
            'role' => 'ADMIN',
            'permissions' => ['site-settings.view' => false, 'site-settings.edit' => true],
        ]);
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/site-settings')
            ->assertForbidden();
    }
    public function test_super_admin_can_view_site_settings(): void
    {
        $admin = $this->admin(AdminRole::SUPER_ADMIN);
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/site-settings')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('settings.siteName', SiteDefaults::settings()['siteName']);
    }

    public function test_get_site_settings_does_not_create_missing_settings_record(): void
    {
        SiteSettings::query()->whereKey('main')->delete();
        $admin = $this->admin(AdminRole::SUPER_ADMIN);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/site-settings')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('settings.id', 'main')
            ->assertJsonPath('settings.siteName', SiteDefaults::settings()['siteName'])
            ->assertJsonPath('settings.phone', null);

        $this->assertDatabaseMissing('SiteSettings', ['id' => 'main']);
    }
    private function assertSiteSettingsOriginRejected(array $headers): void
    {
        $admin = $this->admin(AdminRole::SUPER_ADMIN);
        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/site-settings', ['siteName' => 'Synthetic Origin Settings'], $headers)
            ->assertForbidden();
    }
    private function admin(AdminRole $role): AdminUser
    {
        return AdminUser::create([
            'name' => 'Synthetic Site Settings Admin',
            'email' => uniqid('site-settings-', true).'@example.invalid',
            'passwordHash' => Hash::make('synthetic-site-settings-password'),
            'role' => $role,
            'isActive' => true,
        ]);
    }
}
