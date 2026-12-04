<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SiteSettingsBrandingApiTest extends TestCase
{
    use DatabaseTransactions;

    private const HEADERS = ['Origin' => 'http://localhost', 'Host' => 'localhost', 'Accept' => 'application/json'];
    private string $mediaRoot;

    protected function setUp(): void
    {
        parent::setUp();
        $this->mediaRoot = storage_path('framework/testing/media-'.bin2hex(random_bytes(8)));
        config(['media.root' => $this->mediaRoot]);
    }

    protected function tearDown(): void
    {
        if (isset($this->mediaRoot) && is_dir($this->mediaRoot)) File::deleteDirectory($this->mediaRoot);
        parent::tearDown();
    }

    private function admin(AdminRole $role = AdminRole::SUPER_ADMIN): AdminUser
    {
        return AdminUser::create(['name' => 'Synthetic Admin', 'email' => uniqid('branding-', true).'@example.invalid', 'passwordHash' => Hash::make('synthetic-password-123'), 'role' => $role, 'isActive' => true]);
    }

    private function putSettings(array $data)
    {
        return $this->actingAs($this->admin(), 'sanctum')->putJson('/api/admin/site-settings', ['siteName' => 'Test Merkezi'] + $data, self::HEADERS);
    }

    public function test_fresh_install_returns_neutral_defaults(): void
    {
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/admin/site-settings', self::HEADERS)
            ->assertOk()->assertJsonPath('settings.brandColor', '#0a3a82')->assertJsonCount(3, 'settings.features');
    }

    public function test_branding_fields_are_saved_and_returned(): void
    {
        $features = [['title' => 'A', 'text' => 'a'], ['title' => 'B', 'text' => 'b'], ['title' => 'C', 'text' => 'c']];
        $this->putSettings(['city' => 'Afyon', 'brandColor' => '#0A3A82', 'heroTitle' => 'Başlık', 'seoDescription' => 'Açıklama', 'heroEyebrow' => 'Üst', 'heroText' => 'Metin', 'centersIntro' => 'Giriş', 'features' => $features, 'logoUrl' => '/images/afyoncan-logo.png'])
            ->assertOk()->assertJsonPath('settings.brandColor', '#0a3a82');
        $this->getJson('/api/admin/site-settings', self::HEADERS)->assertOk()
            ->assertJsonPath('settings.city', 'Afyon')->assertJsonPath('settings.heroTitle', 'Başlık')
            ->assertJsonPath('settings.features.1.title', 'B')->assertJsonPath('settings.logoUrl', '/images/afyoncan-logo.png');
    }

    public function test_low_contrast_color_is_rejected_with_spec_message(): void
    {
        $this->putSettings(['brandColor' => '#ffff00'])->assertStatus(400)
            ->assertJsonPath('error', 'Seçilen renk beyaz zemin üzerinde okunaklı değil. Daha koyu bir renk seçin.');
    }

    public function test_invalid_values_are_rejected(): void
    {
        $this->putSettings(['brandColor' => 'red'])->assertStatus(400);
        $this->putSettings(['features' => [['title' => 'A', 'text' => 'a'], ['title' => 'B', 'text' => 'b']]])->assertStatus(400);
        $this->putSettings(['logoUrl' => 'https://evil.test/x.png'])->assertStatus(400);
        $this->putSettings(['heroImageUrl' => '/images/../secret.png'])->assertStatus(400);
        $this->putSettings(['heroTitle' => str_repeat('a', 161)])->assertStatus(400);
    }

    public function test_blank_values_become_null_and_default_applies(): void
    {
        $this->putSettings(['logoUrl' => '', 'brandColor' => '', 'city' => ' '])->assertOk()
            ->assertJsonPath('settings.logoUrl', null)->assertJsonPath('settings.brandColor', '#0a3a82');
    }

    public function test_upload_requires_permission_and_stores_under_branding(): void
    {
        $this->actingAs($this->admin(AdminRole::EDITOR), 'sanctum')
            ->post('/api/admin/site-settings/upload', ['file' => UploadedFile::fake()->image('a.png', 1, 1)], self::HEADERS)->assertForbidden();

        $response = $this->actingAs($this->admin(), 'sanctum')
            ->post('/api/admin/site-settings/upload', ['file' => UploadedFile::fake()->image('a.png', 1, 1)], self::HEADERS)
            ->assertOk()->assertJsonPath('success', true);
        $this->assertMatchesRegularExpression('#^/uploads/branding/[a-f0-9]{32}\.webp$#', $response->json('imageUrl'));
    }

    public function test_pages_upload_stores_under_pages(): void
    {
        $response = $this->actingAs($this->admin(), 'sanctum')
            ->post('/api/admin/pages/upload', ['file' => UploadedFile::fake()->image('a.png', 4, 4)], self::HEADERS)->assertOk();
        $this->assertMatchesRegularExpression('#^/uploads/pages/[a-f0-9]{32}\.webp$#', $response->json('imageUrl'));
    }
}
