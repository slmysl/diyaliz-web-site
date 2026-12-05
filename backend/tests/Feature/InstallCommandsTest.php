<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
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

    public function test_status_connection_failure_returns_1(): void
    {
        $conn = config('database.default');
        $originalPort = config("database.connections.$conn.port");
        try {
            config(["database.connections.$conn.port" => 1]);
            DB::purge($conn);

            $this->artisan('site:install-status')
                ->expectsOutput('Veritabanına bağlanılamadı.')
                ->assertExitCode(1);
            $this->assertFalse(SetupCode::exists());
        } finally {
            config(["database.connections.$conn.port" => $originalPort]);
            DB::purge($conn);
            DB::reconnect($conn);
        }
    }

    public function test_setup_code_prints_and_writes_file(): void
    {
        $this->artisan('site:setup-code')
            ->expectsOutputToContain('KOD: ')
            ->assertExitCode(0);

        $this->assertTrue(SetupCode::exists());
    }
}
