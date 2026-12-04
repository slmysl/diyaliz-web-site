<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

class GrantNewContentPermissionsTest extends TestCase
{
    private const NEW_KEYS = [
        'site-settings.upload', 'pages.view', 'pages.edit', 'pages.upload',
        'centers.view', 'centers.create', 'centers.edit', 'centers.delete',
    ];

    private function migration(): object
    {
        return require dirname(__DIR__, 2).'/database/migrations/2026_12_04_000005_grant_new_content_permissions.php';
    }

    public function test_new_keys_match_the_migration_and_known_permissions(): void
    {
        $this->assertSame(self::NEW_KEYS, $this->migration()::NEW_KEYS);
        foreach (self::NEW_KEYS as $key) {
            $this->assertContains($key, \App\Services\Api\AdminPermissionService::PERMISSIONS);
        }
    }

    public function test_site_settings_editors_get_all_missing_new_keys(): void
    {
        $out = $this->migration()::grant(['site-settings.view' => true, 'site-settings.edit' => true, 'faq.view' => false]);

        foreach (self::NEW_KEYS as $key) {
            $this->assertTrue($out[$key], $key);
        }
        $this->assertTrue($out['site-settings.view']);
        $this->assertFalse($out['faq.view']);
    }

    public function test_explicit_false_is_never_flipped(): void
    {
        $out = $this->migration()::grant(['site-settings.edit' => true, 'centers.delete' => false, 'pages.upload' => false]);

        $this->assertFalse($out['centers.delete']);
        $this->assertFalse($out['pages.upload']);
        $this->assertTrue($out['centers.create']);
        $this->assertTrue($out['pages.edit']);
    }

    public function test_roles_without_site_settings_edit_are_unchanged(): void
    {
        foreach ([[], ['site-settings.view' => true], ['site-settings.edit' => false], ['site-settings.edit' => 'true'], ['site-settings.edit' => 1]] as $permissions) {
            $this->assertSame($permissions, $this->migration()::grant($permissions));
        }
    }

    public function test_already_complete_role_is_unchanged(): void
    {
        $full = ['site-settings.edit' => true] + array_fill_keys(self::NEW_KEYS, true);

        $this->assertSame($full, $this->migration()::grant($full));
    }
}
