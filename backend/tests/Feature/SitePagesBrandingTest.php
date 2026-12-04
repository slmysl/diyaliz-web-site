<?php

namespace Tests\Feature;

use App\Models\Center;
use App\Models\Page;
use App\Models\SiteSettings;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class SitePagesBrandingTest extends TestCase
{
    use DatabaseTransactions;

    private function settings(array $attrs): void
    {
        SiteSettings::updateOrCreate(['id' => 'main'], $attrs);
    }

    public function test_home_shows_stored_hero_title(): void
    {
        $this->settings(['siteName' => 'Test Klinik', 'heroTitle' => 'Kayıtlı Kahraman Başlık']);

        $this->get('/')->assertOk()->assertSee('Kayıtlı Kahraman Başlık')->assertSee('Test Klinik');
    }

    public function test_brand_color_is_emitted_as_css_variable(): void
    {
        $this->settings(['brandColor' => '#123456']);

        $this->get('/')->assertOk()->assertSee('--brand:#123456', false);
    }

    public function test_page_record_is_rendered_and_sanitized(): void
    {
        Page::updateOrCreate(['slug' => 'hakkimizda'], [
            'title' => 'Hakkımızda', 'intro' => 'Kısa giriş',
            'bodyHtml' => '<p>Özel gövde metni</p><script>alert(1)</script>', 'imageUrl' => null,
        ]);

        $this->get('/hakkimizda')->assertOk()->assertSee('Özel gövde metni')->assertDontSee('<script>alert(1)', false);
    }

    public function test_default_page_is_served_without_a_record(): void
    {
        Page::where('slug', 'misyon-vizyon')->delete();

        $this->get('/misyon-vizyon')->assertOk()->assertSee('Misyonumuz');
    }

    public function test_centers_page_lists_centers_in_order(): void
    {
        Center::query()->delete();
        Center::create(['name' => 'İkinci Merkez', 'description' => 'b', 'linkUrl' => null, 'sortOrder' => 2]);
        Center::create(['name' => 'Birinci Merkez', 'description' => 'a', 'linkUrl' => 'https://example.com/', 'sortOrder' => 1]);

        $this->get('/merkezlerimiz')->assertOk()->assertSeeInOrder(['Birinci Merkez', 'İkinci Merkez']);
    }

    public function test_empty_center_list_shows_contact_card(): void
    {
        Center::query()->delete();

        $this->get('/merkezlerimiz')->assertOk()->assertSee('İletişim ve Yol Tarifi');
    }
}
