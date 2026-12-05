<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use App\Services\SiteInstaller;
use App\Support\SetupCode;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class InstallCommandsTest extends TestCase
{
    private ?string $codePath = null;

    protected function setUp(): void
    {
        parent::setUp();
        $this->codePath = sys_get_temp_dir().DIRECTORY_SEPARATOR.uniqid('setup-code-', true);
        config(['install.code_path' => $this->codePath]);
    }

    protected function tearDown(): void
    {
        if ($this->codePath !== null && is_file($this->codePath)) {
            @unlink($this->codePath);
        }
        parent::tearDown();
    }

    private function beginTx(): void
    {
        DB::beginTransaction();
        $this->beforeApplicationDestroyed(fn () => DB::rollBack());
    }

    public function test_status_needs_install_when_db_username_empty(): void
    {
        $conn = config('database.default');
        config(["database.connections.$conn.username" => '']);

        $this->artisan('site:install-status')
            ->expectsOutput('Kurulum gerekli: veritabanı ayarlanmamış.')
            ->assertExitCode(3);
    }

    public function test_status_needs_install_without_super_admin(): void
    {
        $this->beginTx();
        AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->delete();

        $this->artisan('site:install-status')
            ->expectsOutput('Kurulum gerekli: süper yönetici yok.')
            ->assertExitCode(3);
    }

    public function test_status_installed_with_super_admin(): void
    {
        $this->beginTx();
        AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->delete();
        AdminUser::create([
            'name' => 'Test',
            'email' => uniqid('s-', true).'@example.invalid',
            'passwordHash' => password_hash('uzun-sifre-12345', PASSWORD_DEFAULT),
            'role' => AdminRole::SUPER_ADMIN,
            'isActive' => true,
        ]);

        $this->artisan('site:install-status')
            ->expectsOutput('Site kurulu.')
            ->assertExitCode(0);
    }

    public function test_status_connection_failure_returns_4(): void
    {
        $this->withUnreachableDatabase(function (): void {
            $this->artisan('site:install-status')
                ->expectsOutput('Veritabanına bağlanılamadı.')
                ->assertExitCode(4);
            $this->assertFalse(SetupCode::exists());
        });
    }

    public function test_status_does_not_report_app_errors_as_database_unreachable(): void
    {
        $this->app->instance(SiteInstaller::class, new class extends SiteInstaller
        {
            public function hasSuperAdmin(): bool
            {
                throw new \Error('Class "Eski" not found');
            }
        });

        $this->expectException(\Error::class);
        $this->artisan('site:install-status')->run();
    }

    private function superAdmin(): void
    {
        AdminUser::create([
            'name' => 'Test',
            'email' => uniqid('s-', true).'@example.invalid',
            'passwordHash' => password_hash('uzun-sifre-12345', PASSWORD_DEFAULT),
            'role' => AdminRole::SUPER_ADMIN,
            'isActive' => true,
        ]);
    }

    private function withUnreachableDatabase(callable $callback): void
    {
        $conn = config('database.default');
        $originalPort = config("database.connections.$conn.port");
        try {
            config(["database.connections.$conn.port" => 1]);
            DB::purge($conn);
            $callback();
        } finally {
            config(["database.connections.$conn.port" => $originalPort]);
            DB::purge($conn);
            DB::reconnect($conn);
        }
    }

    public function test_setup_code_prints_and_writes_file_when_install_needed(): void
    {
        $this->beginTx();
        AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->delete();

        $this->artisan('site:setup-code')
            ->expectsOutputToContain('KOD: ')
            ->assertExitCode(0);

        $this->assertTrue(SetupCode::exists());
    }

    public function test_setup_code_refuses_on_installed_site(): void
    {
        $this->beginTx();
        $this->superAdmin();

        $this->artisan('site:setup-code')
            ->expectsOutputToContain('Site kurulu')
            ->doesntExpectOutputToContain('KOD: ')
            ->assertExitCode(1);

        $this->assertFileDoesNotExist($this->codePath);
    }

    public function test_setup_code_force_overrides_the_check(): void
    {
        $this->beginTx();
        $this->superAdmin();

        $this->artisan('site:setup-code', ['--force' => true])
            ->expectsOutputToContain('KOD: ')
            ->assertExitCode(0);

        $this->assertTrue(SetupCode::exists());
    }

    public function test_setup_code_refuses_when_database_unreachable(): void
    {
        $this->withUnreachableDatabase(function (): void {
            $this->artisan('site:setup-code')
                ->expectsOutputToContain('Veritabanına bağlanılamadı')
                ->doesntExpectOutputToContain('KOD: ')
                ->assertExitCode(1);
            $this->assertFileDoesNotExist($this->codePath);
        });
    }

    public function test_setup_code_clear_removes_file_without_status_check(): void
    {
        SetupCode::generate();
        $this->withUnreachableDatabase(function (): void {
            $this->artisan('site:setup-code', ['--clear' => true])->assertExitCode(0);
            $this->assertFileDoesNotExist($this->codePath);

            $this->artisan('site:setup-code', ['--clear' => true])->assertExitCode(0);
        });
    }

    public function test_setup_code_clear_fails_when_file_cannot_be_removed(): void
    {
        mkdir($this->codePath);
        try {
            $this->artisan('site:setup-code', ['--clear' => true])
                ->expectsOutputToContain('silinemedi')
                ->assertExitCode(1);
        } finally {
            @rmdir($this->codePath);
        }
    }
}
