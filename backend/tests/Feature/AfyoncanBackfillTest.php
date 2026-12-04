<?php

namespace Tests\Feature;

use App\Models\Center;
use App\Models\Page;
use App\Models\SiteSettings;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class AfyoncanBackfillTest extends TestCase
{
    use DatabaseTransactions;

    private function run_(): void
    {
        (require base_path('database/migrations/2026_12_04_000004_backfill_afyoncan_content.php'))->up();
    }

    private function reset(): void
    {
        SiteSettings::query()->delete();
        Page::query()->delete();
        Center::query()->delete();
    }

    private function row(array $attrs): void
    {
        (new SiteSettings)->forceFill(['id' => 'main'] + $attrs)->save();
    }

    public function test_afyon_row_gets_empty_fields_filled_without_overwriting(): void
    {
        $this->reset();
        $this->row(['siteName' => 'Afyon Can Diyaliz', 'phone' => '0 555 000 00 00']);

        $this->run_();

        $s = SiteSettings::find('main');
        $this->assertSame('0 555 000 00 00', $s->phone);
        $this->assertSame('/images/afyoncan-logo.png', $s->logoUrl);
        $this->assertSame('/images/afyoncan-favicon.ico', $s->faviconUrl);
        $this->assertSame('Afyonkarahisar', $s->city);
        $this->assertCount(3, $s->features);
        $this->assertSame(3, Page::query()->count());
        $this->assertSame('/images/bina.jpg', Page::where('slug', 'hakkimizda')->first()->imageUrl);
        $this->assertSame(3, Center::query()->count());
        $this->assertNull(Center::where('sortOrder', 0)->first()->linkUrl);
    }

    public function test_existing_pages_and_centers_are_not_overwritten(): void
    {
        $this->reset();
        $this->row(['siteName' => 'Afyon Can Diyaliz']);
        Page::create(['slug' => 'hakkimizda', 'title' => 'Özel', 'bodyHtml' => '<p>x</p>']);
        Center::create(['name' => 'Tek', 'description' => 'd', 'sortOrder' => 0]);

        $this->run_();

        $this->assertSame('Özel', Page::where('slug', 'hakkimizda')->first()->title);
        $this->assertSame(3, Page::query()->count());
        $this->assertSame(1, Center::query()->count());
    }

    public function test_other_site_name_writes_nothing(): void
    {
        $this->reset();
        config(['app.url' => 'https://baska-merkez.example']);
        $this->row(['siteName' => 'Başka Diyaliz']);

        $this->run_();

        $this->assertNull(SiteSettings::find('main')->logoUrl);
        $this->assertNull(SiteSettings::find('main')->faviconUrl);
        $this->assertSame(0, Page::query()->count());
        $this->assertSame(0, Center::query()->count());
    }

    public function test_afyoncan_host_fills_empty_fields_even_when_site_name_differs(): void
    {
        $this->reset();
        config(['app.url' => 'https://afyoncandiyaliz.com']);
        $this->row(['siteName' => 'Afyon Can Diyaliz Merkezi']);

        $this->run_();

        $s = SiteSettings::find('main');
        $this->assertSame('Afyon Can Diyaliz Merkezi', $s->siteName);
        $this->assertSame('/images/afyoncan-logo.png', $s->logoUrl);
        $this->assertSame('/images/hero.jpg', $s->heroImageUrl);
        $this->assertSame('0 272 213 30 09', $s->phone);
        $this->assertSame(3, Page::query()->count());
    }

    public function test_running_twice_does_not_duplicate(): void
    {
        $this->reset();
        $this->row(['siteName' => 'Afyon Can Diyaliz']);

        $this->run_();
        $this->run_();

        $this->assertSame(3, Page::query()->count());
        $this->assertSame(3, Center::query()->count());
        $this->assertSame(1, SiteSettings::query()->count());
    }

    public function test_no_row_and_unrelated_app_url_writes_nothing(): void
    {
        $this->reset();
        config(['app.url' => 'https://baska-merkez.example']);

        $this->run_();

        $this->assertSame(0, SiteSettings::query()->count());
    }

    public function test_no_row_with_afyoncan_host_creates_row(): void
    {
        $this->reset();
        config(['app.url' => 'https://www.afyoncandiyaliz.com']);

        $this->run_();

        $this->assertSame('Afyon Can Diyaliz', SiteSettings::find('main')->siteName);
    }
}
