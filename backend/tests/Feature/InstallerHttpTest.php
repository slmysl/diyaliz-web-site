<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use App\Services\SiteInstaller;
use App\Support\EnvFileWriter;
use App\Support\SetupCode;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\Support\UnreadableFileStream;
use Tests\TestCase;

class InstallerHttpTest extends TestCase
{
    use DatabaseTransactions;

    private const PW = 'uzun-sifre-12345';

    private string $codePath;

    private string $envPath;

    protected function setUp(): void
    {
        parent::setUp();
        $this->codePath = tempnam(sys_get_temp_dir(), 'kurulum');
        @unlink($this->codePath);
        $this->envPath = tempnam(sys_get_temp_dir(), 'env');
        file_put_contents($this->envPath, file_get_contents(base_path('.env.example')));
        config([
            'install.code_path' => $this->codePath,
            'install.env_path' => $this->envPath,
            'install.cache_after_install' => false,
        ]);
    }

    protected function tearDown(): void
    {
        @unlink($this->codePath);
        @unlink($this->envPath);
        parent::tearDown();
    }

    public function test_without_code_file_install_routes_404_and_home_ok(): void
    {
        $this->assertNoStore($this->get('/kurulum')->assertNotFound());
        $this->assertNoStore($this->post('/kurulum')->assertNotFound());
        $this->get('/')->assertOk();
    }

    public function test_with_code_redirects_web_and_blocks_api(): void
    {
        SetupCode::generate();
        $this->get('/')->assertRedirect('/kurulum');
        $this->get('/hakkimizda')->assertRedirect('/kurulum');
        $this->getJson('/api/doctors')->assertStatus(503)
            ->assertJsonPath('error', 'Site kurulumu tamamlanmadı.');
        $this->getJson('/api/health')->assertOk();
    }

    public function test_form_shows_defaults(): void
    {
        SetupCode::generate();
        $response = $this->get('/kurulum');
        $response->assertOk()->assertSee('127.0.0.1')->assertSee('3306')->assertSee('https://localhost');
        $this->assertNull($response->headers->get('Set-Cookie'));
        $this->assertCount(0, $response->headers->getCookies());
    }

    public function test_malformed_env_falls_back_to_defaults(): void
    {
        SetupCode::generate();
        file_put_contents($this->envPath, "BAD LINE WITH SPACES=\nFOO=\"unterminated\n");
        $this->get('/kurulum')->assertOk()->assertSee('127.0.0.1');
    }

    public function test_post_with_foreign_origin_is_403(): void
    {
        SetupCode::generate();
        $this->post('/kurulum', [], ['Origin' => 'https://evil.example'])->assertForbidden();
        $this->post('/kurulum')->assertForbidden();
        $this->post('/kurulum', [], ['Origin' => 'https://localhost:80'])->assertForbidden();
        $this->post('/kurulum', [], ['Origin' => 'http://localhost'])->assertStatus(422);
    }

    public function test_referer_only_post_is_checked(): void
    {
        SetupCode::generate();
        $this->post('/kurulum', [], ['Referer' => 'https://evil.example/kurulum'])->assertForbidden();
        $this->post('/kurulum', [], ['Referer' => 'https://localhost:80/kurulum'])->assertForbidden();
        $this->post('/kurulum', [], ['Referer' => 'http://localhost/kurulum'])->assertStatus(422);
    }

    public function test_locked_code_shows_new_code_message(): void
    {
        SetupCode::generate();
        $data = json_decode(file_get_contents($this->codePath), true);
        $data['attempts'] = 10;
        file_put_contents($this->codePath, json_encode($data));
        $this->get('/kurulum')->assertOk()
            ->assertSee('Betiği tekrar çalıştırıp yeni kod alın')
            ->assertDontSee('<form', false);
    }

    /** @return array<string, string> */
    private function validPayload(string $code): array
    {
        $db = config('database.connections.mysql');

        return [
            'code' => $code,
            'dbHost' => (string) $db['host'],
            'dbPort' => (string) $db['port'],
            'dbDatabase' => (string) $db['database'],
            'dbUsername' => (string) $db['username'],
            'dbPassword' => (string) $db['password'],
            'appUrl' => 'https://ornek-diyaliz.test',
            'adminName' => 'Kurulum Yönetici',
            'adminEmail' => uniqid('kurulum-', true).'@example.invalid',
            'adminPassword' => self::PW,
            'adminPasswordConfirmation' => self::PW,
        ];
    }

    private function install(array $payload)
    {
        return $this->post('/kurulum', $payload, ['Origin' => 'http://localhost']);
    }

    private function noSuperAdmin(): void
    {
        AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->delete();
    }

    private function superAdminCount(): int
    {
        return AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->count();
    }

    public function test_wrong_code_shows_remaining_and_writes_nothing(): void
    {
        $code = SetupCode::generate();
        $before = file_get_contents($this->envPath);
        $payload = $this->validPayload($code === '0000-0000' ? '1111-1111' : '0000-0000');

        $this->install($payload)->assertStatus(422)
            ->assertSee('Kurulum kodu hatalı (kalan deneme: 9)')
            ->assertDontSee(self::PW);
        $this->assertSame($before, file_get_contents($this->envPath));
        $this->assertSame(9, SetupCode::remainingAttempts());
    }

    public function test_array_code_does_not_crash(): void
    {
        SetupCode::generate();
        $this->post('/kurulum', ['code' => ['1'], 'dbPort' => ['x']], ['Origin' => 'http://localhost'])
            ->assertStatus(422);
    }

    public function test_invalid_fields_rerender_without_password(): void
    {
        $this->noSuperAdmin();
        $code = SetupCode::generate();
        $before = file_get_contents($this->envPath);
        $payload = $this->validPayload($code);
        $payload['adminPasswordConfirmation'] = 'baska-sifre-99999';

        $this->install($payload)->assertStatus(422)
            ->assertSee('Şifreler eşleşmiyor.')
            ->assertSee($payload['adminEmail'])
            ->assertDontSee(self::PW)
            ->assertDontSee('baska-sifre-99999')
            ->assertDontSee((string) config('database.connections.mysql.password'));
        $this->assertSame($before, file_get_contents($this->envPath));
    }

    public function test_field_rules(): void
    {
        $code = SetupCode::generate();
        $payload = $this->validPayload($code);
        $payload = array_merge($payload, [
            'dbHost' => '',
            'dbPort' => '70000',
            'dbDatabase' => 'kötü ad',
            'dbUsername' => '',
            'appUrl' => 'https://ornek.test/yol',
        ]);

        $this->install($payload)->assertStatus(422)
            ->assertSee('Veritabanı sunucusu zorunludur.')
            ->assertSee('Port 1 ile 65535 arasında olmalıdır.')
            ->assertSee('Veritabanı adı geçersiz.')
            ->assertSee('Veritabanı kullanıcısı zorunludur.')
            ->assertSee('Site adresi geçersiz.');
    }

    public function test_bad_db_credentials_show_error(): void
    {
        // The controller purges the connection here, which drops this test's transaction:
        // nothing may be written to the database before the POST in this test.
        $username = (string) config('database.connections.mysql.username');
        $code = SetupCode::generate();
        $before = file_get_contents($this->envPath);
        $payload = $this->validPayload($code);
        $payload['dbUsername'] = 'yok_boyle_kullanici';
        $payload['dbPassword'] = 'yanlis-parola-777';

        $this->install($payload)->assertStatus(422)
            ->assertSee('Veritabanına bağlanılamadı')
            ->assertDontSee('yanlis-parola-777')
            ->assertDontSee(self::PW)
            ->assertDontSee('SQL:');
        $this->assertSame($before, file_get_contents($this->envPath));
        $this->assertSame('ok', SetupCode::status());
        $this->assertSame($username, config('database.connections.mysql.username'));
        DB::connection()->getPdo();
    }

    public function test_successful_install(): void
    {
        $this->noSuperAdmin();
        $code = SetupCode::generate();
        $pdo = DB::connection()->getPdo();
        $payload = $this->validPayload($code);

        $this->install($payload)->assertOk()
            ->assertSee('Kurulum tamamlandı')
            ->assertSee('/admin/giris');

        $this->assertSame($pdo, DB::connection()->getPdo(), 'Connection must not be purged when credentials are unchanged.');
        $this->assertGreaterThanOrEqual(1, DB::transactionLevel());

        $env = new EnvFileWriter($this->envPath);
        $this->assertSame('https://ornek-diyaliz.test', $env->get('APP_URL'));
        $this->assertSame('true', $env->get('SESSION_SECURE_COOKIE'));
        $this->assertSame('ornek-diyaliz.test,www.ornek-diyaliz.test', $env->get('SANCTUM_STATEFUL_DOMAINS'));
        $this->assertSame($payload['dbDatabase'], $env->get('DB_DATABASE'));
        $this->assertSame($payload['dbUsername'], $env->get('DB_USERNAME'));
        $this->assertSame($payload['dbPassword'], $env->get('DB_PASSWORD'));
        $media = (string) $env->get('MEDIA_ROOT');
        $this->assertMatchesRegularExpression('#^(/|[A-Za-z]:[\\\\/])#', $media);
        $this->assertStringNotContainsString('..', $media);
        $this->assertStringEndsWith('/backend/storage/app/uploads', str_replace('\\', '/', $media));
        $content = file_get_contents($this->envPath);
        $this->assertStringContainsString("SESSION_COOKIE=diyaliz_admin_session\n", $content);
        $this->assertStringContainsString("GEMINI_MODEL=gemini-3.5-flash-lite\n", $content);
        $this->assertStringContainsString("MAIL_FROM_NAME=\"\${APP_NAME}\"\n", $content);

        $admin = AdminUser::query()->where('email', $payload['adminEmail'])->first();
        $this->assertNotNull($admin);
        $this->assertSame(AdminRole::SUPER_ADMIN, $admin->role);
        $this->assertTrue(Hash::check(self::PW, $admin->passwordHash));
        $this->assertFalse(SetupCode::exists());
    }

    public function test_blank_password_keeps_existing(): void
    {
        $this->noSuperAdmin();
        $password = (string) config('database.connections.mysql.password');
        (new EnvFileWriter($this->envPath))->set(['DB_PASSWORD' => $password]);
        $code = SetupCode::generate();
        $pdo = DB::connection()->getPdo();
        $payload = $this->validPayload($code);
        $payload['dbPassword'] = '';

        $this->install($payload)->assertOk()->assertSee('Kurulum tamamlandı');

        $this->assertSame($pdo, DB::connection()->getPdo());
        $this->assertSame($password, (new EnvFileWriter($this->envPath))->get('DB_PASSWORD'));
    }

    public function test_second_post_after_success_is_404(): void
    {
        $this->noSuperAdmin();
        $payload = $this->validPayload(SetupCode::generate());

        $this->install($payload)->assertOk();
        $this->install($payload)->assertNotFound();
        $this->get('/kurulum')->assertNotFound();
        $this->assertSame(1, $this->superAdminCount());
    }

    public function test_existing_super_admin_is_not_duplicated(): void
    {
        $this->noSuperAdmin();
        AdminUser::create([
            'name' => 'Mevcut',
            'email' => uniqid('mevcut-', true).'@example.invalid',
            'passwordHash' => Hash::make(self::PW),
            'role' => AdminRole::SUPER_ADMIN,
            'isActive' => true,
        ]);
        $payload = $this->validPayload(SetupCode::generate());

        $this->install($payload)->assertOk()->assertSee('Süper yönetici zaten mevcuttu');
        $this->assertSame(1, $this->superAdminCount());
        $this->assertFalse(AdminUser::query()->where('email', $payload['adminEmail'])->exists());
    }

    public function test_locked_code_at_post_shows_blocked_page(): void
    {
        $payload = $this->validPayload(SetupCode::generate());
        $data = json_decode(file_get_contents($this->codePath), true);
        $data['attempts'] = 10;
        file_put_contents($this->codePath, json_encode($data));

        $this->install($payload)->assertStatus(422)
            ->assertSee('Betiği tekrar çalıştırıp yeni kod alın')
            ->assertDontSee('<form', false);
    }

    public function test_unreadable_code_file_does_not_break_the_site(): void
    {
        config(['install.code_path' => UnreadableFileStream::register()]);
        try {
            $this->get('/')->assertOk();
            $this->getJson('/api/health')->assertOk();
            $this->get('/kurulum')->assertNotFound();
        } finally {
            UnreadableFileStream::unregister();
        }
    }

    public function test_origin_mismatch_explains_proxy_setup(): void
    {
        SetupCode::generate();
        $this->post('/kurulum', [], ['Origin' => 'http://evil.example'])->assertForbidden()
            ->assertSee('Cloudflare')
            ->assertSee('Full')
            ->assertSee('TRUSTED_PROXIES');
    }

    public function test_install_responses_are_not_cacheable(): void
    {
        $code = SetupCode::generate();
        $this->assertNoStore($this->get('/kurulum')->assertOk());
        $this->assertNoStore($this->post('/kurulum', [], ['Origin' => 'https://evil.example'])->assertForbidden());
        $this->assertNoStore($this->install($this->validPayload($code === '0000-0000' ? '1111-1111' : '0000-0000'))->assertStatus(422));
        $this->assertNoStore($this->get('/')->assertRedirect('/kurulum'));
        $this->assertNoStore($this->getJson('/api/doctors')->assertStatus(503));
    }

    public function test_successful_install_response_is_not_cacheable(): void
    {
        $this->noSuperAdmin();
        $this->assertNoStore($this->install($this->validPayload(SetupCode::generate()))->assertOk());
    }

    private function assertNoStore($response): void
    {
        $this->assertStringContainsString('no-store', (string) $response->headers->get('Cache-Control'));
    }

    public function test_code_file_that_cannot_be_deleted_is_reported(): void
    {
        $this->noSuperAdmin();
        $codePath = $this->codePath;
        // Leaves a directory at the code path so the final unlink() fails.
        $this->app->instance(SiteInstaller::class, new class($codePath) extends SiteInstaller
        {
            public function __construct(private string $codePath) {}

            public function createSuperAdmin(string $name, string $email, string $password): AdminUser
            {
                $admin = parent::createSuperAdmin($name, $email, $password);
                unlink($this->codePath);
                mkdir($this->codePath);

                return $admin;
            }
        });
        $payload = $this->validPayload(SetupCode::generate());

        try {
            $this->install($payload)->assertStatus(500)
                ->assertSee('Kurulum kodu dosyası silinemedi: storage/app/kurulum.json dosyasını silin.')
                ->assertDontSee('Kurulum tamamlandı');
        } finally {
            @rmdir($codePath);
        }
    }

    public function test_db_error_during_install_shows_generic_message(): void
    {
        $this->noSuperAdmin();
        $this->app->instance(SiteInstaller::class, new class extends SiteInstaller
        {
            public function createSuperAdmin(string $name, string $email, string $password): AdminUser
            {
                throw new QueryException('mysql', 'insert into `AdminUser` (`email`) values (?)', [$email], new \PDOException('SQLSTATE[23000]: Integrity constraint violation'));
            }
        });
        $payload = $this->validPayload(SetupCode::generate());

        $this->install($payload)->assertStatus(422)
            ->assertSee('Veritabanı işlemi başarısız oldu')
            ->assertDontSee('SQL:')
            ->assertDontSee('SQLSTATE')
            ->assertDontSee('insert into');
        $this->assertSame('ok', SetupCode::status());
        $this->assertSame(0, $this->superAdminCount());
    }
}
