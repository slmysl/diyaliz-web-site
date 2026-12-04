<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use App\Models\SiteSettings;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SiteInstallCommandTest extends TestCase
{
    use DatabaseTransactions;

    private const PW = 'uzun-sifre-12345';

    private function noSuperAdmin(): void
    {
        AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->delete();
    }

    public function test_runs_twice_non_interactively_without_error_and_creates_no_admin(): void
    {
        SiteSettings::query()->delete();
        $this->noSuperAdmin();

        $this->artisan('site:install', ['--no-interaction' => true])->assertExitCode(0);
        $this->assertNotNull(SiteSettings::find('main'));
        $this->artisan('site:install', ['--no-interaction' => true])->assertExitCode(0);

        $this->assertSame(1, SiteSettings::query()->count());
        $this->assertFalse(AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->exists());
    }

    public function test_interactive_creates_super_admin(): void
    {
        $this->noSuperAdmin();
        $email = uniqid('i-', true).'@example.invalid';

        $this->artisan('site:install')
            ->expectsQuestion('Ad Soyad', 'Test Yönetici')
            ->expectsQuestion('E-posta', $email)
            ->expectsQuestion('Şifre (en az 12 karakter)', self::PW)
            ->expectsQuestion('Şifre (tekrar)', self::PW)
            ->assertExitCode(0);

        $a = AdminUser::where('email', $email)->first();
        $this->assertSame(AdminRole::SUPER_ADMIN, $a->role);
        $this->assertTrue($a->isActive);
        $this->assertTrue(Hash::check(self::PW, $a->passwordHash));
    }

    public function test_short_password_and_mismatch_are_reasked(): void
    {
        $this->noSuperAdmin();
        $email = uniqid('i-', true).'@example.invalid';

        $this->artisan('site:install')
            ->expectsQuestion('Ad Soyad', 'Test')
            ->expectsQuestion('E-posta', $email)
            ->expectsQuestion('Şifre (en az 12 karakter)', 'kisa')
            ->expectsOutputToContain('en az 12 karakter')
            ->expectsQuestion('Şifre (en az 12 karakter)', self::PW)
            ->expectsQuestion('Şifre (tekrar)', 'baska-sifre-12345')
            ->expectsOutputToContain('eşleşmiyor')
            ->expectsQuestion('Şifre (en az 12 karakter)', self::PW)
            ->expectsQuestion('Şifre (tekrar)', self::PW)
            ->assertExitCode(0);

        $this->assertTrue(Hash::check(self::PW, AdminUser::where('email', $email)->first()->passwordHash));
    }

    public function test_invalid_and_duplicate_email_are_reasked(): void
    {
        $this->noSuperAdmin();
        $dup = uniqid('d-', true).'@example.invalid';
        AdminUser::create(['name' => 'Var', 'email' => $dup, 'passwordHash' => Hash::make(self::PW), 'role' => AdminRole::ADMIN, 'isActive' => true]);
        $email = uniqid('i-', true).'@example.invalid';

        $this->artisan('site:install')
            ->expectsQuestion('Ad Soyad', 'Test')
            ->expectsQuestion('E-posta', 'gecersiz')
            ->expectsOutputToContain('Geçerli bir e-posta')
            ->expectsQuestion('E-posta', $dup)
            ->expectsOutputToContain('zaten kayıtlı')
            ->expectsQuestion('E-posta', $email)
            ->expectsQuestion('Şifre (en az 12 karakter)', self::PW)
            ->expectsQuestion('Şifre (tekrar)', self::PW)
            ->assertExitCode(0);

        $this->assertNotNull(AdminUser::where('email', $email)->first());
    }

    public function test_existing_super_admin_skips_prompts(): void
    {
        $this->noSuperAdmin();
        AdminUser::create(['name' => 'S', 'email' => uniqid('s-', true).'@example.invalid', 'passwordHash' => Hash::make(self::PW), 'role' => AdminRole::SUPER_ADMIN, 'isActive' => true]);
        $before = AdminUser::count();

        $this->artisan('site:install')->expectsOutputToContain('zaten mevcut')->assertExitCode(0);

        $this->assertSame($before, AdminUser::count());
    }
}
