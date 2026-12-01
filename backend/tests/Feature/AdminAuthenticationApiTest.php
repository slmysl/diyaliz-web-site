<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminAuthenticationApiTest extends TestCase
{
    use DatabaseTransactions;

    public function test_profile_requires_an_authenticated_admin(): void
    {
        $this->getJson('/api/admin/profile')
            ->assertUnauthorized()
            ->assertJson(['success' => false]);
    }

    public function test_admin_can_login_with_a_bcrypt_hash_and_profile_is_returned(): void
    {
        $admin = AdminUser::create([
            'name' => 'Synthetic Admin',
            'email' => 'synthetic-admin@example.invalid',
            'passwordHash' => Hash::make('synthetic-password-123'),
            'role' => AdminRole::ADMIN,
            'isActive' => true,
        ]);

        $this->postJson('http://127.0.0.1:8000/api/admin/login', [
            'email' => $admin->email,
            'password' => 'synthetic-password-123',
        ], $this->proxyHeaders())
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('admin.id', $admin->id)
            ->assertJsonPath('admin.role', AdminRole::ADMIN->value);

        $this->getJson('/api/admin/profile')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('profile.id', $admin->id);
    }

    public function test_inactive_admin_cannot_login(): void
    {
        $admin = AdminUser::create([
            'name' => 'Inactive Admin',
            'email' => 'inactive-admin@example.invalid',
            'passwordHash' => Hash::make('synthetic-password-123'),
            'role' => AdminRole::ADMIN,
            'isActive' => false,
        ]);

        $this->postJson('http://127.0.0.1:8000/api/admin/login', [
            'email' => $admin->email,
            'password' => 'synthetic-password-123',
        ], $this->proxyHeaders())
            ->assertUnauthorized()
            ->assertJsonPath('error', 'E-posta veya parola hatalı.');
    }
    public function test_login_rejects_a_different_origin_host(): void
    {
        $this->postJson('/api/admin/login', [
            'email' => 'unknown@example.invalid',
            'password' => 'synthetic-password-123',
        ], $this->proxyHeaders(['Origin' => 'http://evil.example']))->assertForbidden()
            ->assertJson(['error' => 'Geçersiz istek kaynağı.']);
    }
    public function test_login_rejects_a_different_origin_port(): void
    {
        $this->postJson('/api/admin/login', [
            'email' => 'unknown@example.invalid',
            'password' => 'synthetic-password-123',
        ], $this->proxyHeaders(['Origin' => 'http://localhost:8080']))->assertForbidden()
            ->assertJson(['error' => 'Geçersiz istek kaynağı.']);
    }
    public function test_login_rejects_a_missing_origin(): void
    {
        $this->postJson('/api/admin/login', [
            'email' => 'unknown@example.invalid',
            'password' => 'synthetic-password-123',
        ], $this->proxyHeaders(['Origin' => null]))->assertForbidden()
            ->assertJson(['error' => 'Geçersiz istek kaynağı.']);
    }
    public function test_login_rejects_an_origin_with_a_different_scheme(): void
    {
        $this->postJson('/api/admin/login', [
            'email' => 'unknown@example.invalid',
            'password' => 'synthetic-password-123',
        ], $this->proxyHeaders(['Origin' => 'https://localhost:3000']))->assertForbidden()
            ->assertJson(['error' => 'Geçersiz istek kaynağı.']);
    }
    public function test_profile_update_rejects_a_different_origin_scheme(): void
    {
        $admin = AdminUser::create([
            'name' => 'Synthetic Profile Admin',
            'email' => 'synthetic-profile-scheme@example.invalid',
            'passwordHash' => Hash::make('synthetic-password-123'),
            'role' => AdminRole::ADMIN,
            'isActive' => true,
        ]);
        $this->loginAdminThroughProxy($admin);
        $this->patchJson('http://127.0.0.1:8000/api/admin/profile', ['name' => 'Updated Synthetic Admin'], $this->proxyHeaders([
            'Origin' => 'https://localhost:3000',
        ]))->assertForbidden()
            ->assertJson(['error' => 'Geçersiz istek kaynağı.']);
    }
    public function test_profile_update_rejects_a_different_origin_port(): void
    {
        $admin = AdminUser::create([
            'name' => 'Synthetic Profile Port Admin',
            'email' => 'synthetic-profile-port@example.invalid',
            'passwordHash' => Hash::make('synthetic-password-123'),
            'role' => AdminRole::ADMIN,
            'isActive' => true,
        ]);
        $this->loginAdminThroughProxy($admin);
        $this->patchJson('http://127.0.0.1:8000/api/admin/profile', ['name' => 'Updated Synthetic Admin'], $this->proxyHeaders([
            'Origin' => 'http://localhost:8080',
        ]))->assertForbidden()
            ->assertJson(['error' => 'Geçersiz istek kaynağı.']);
    }

    /**
     * @param array<string, string|null> $overrides
     * @return array<string, string>
     */
    private function proxyHeaders(array $overrides = []): array
    {
        $headers = [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Origin' => 'http://localhost:3000',
            'Referer' => 'http://localhost:3000/admin/giris',
        ];

        foreach ($overrides as $name => $value) {
            if ($value === null) {
                unset($headers[$name]);
            } else {
                $headers[$name] = $value;
            }
        }

        return $headers;
    }

    private function loginAdminThroughProxy(AdminUser $admin): void
    {
        $this->postJson('http://127.0.0.1:8000/api/admin/login', [
            'email' => $admin->email,
            'password' => 'synthetic-password-123',
        ], $this->proxyHeaders())->assertOk();
    }
}
