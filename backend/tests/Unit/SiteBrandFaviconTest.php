<?php

namespace Tests\Unit;

use App\Support\SiteBrand;
use PHPUnit\Framework\TestCase;

class SiteBrandFaviconTest extends TestCase
{
    public function test_missing_favicon_falls_back_to_neutral_svg_placeholder(): void
    {
        foreach ([null, '', '  '] as $value) {
            $this->assertSame(
                ['href' => '/images/favicon-placeholder.svg', 'type' => 'image/svg+xml', 'appleTouch' => null],
                SiteBrand::favicon($value),
            );
        }
    }

    public function test_stored_favicon_is_used_for_icon_and_apple_touch_icon(): void
    {
        $this->assertSame(
            ['href' => '/uploads/branding/f.webp', 'type' => 'image/webp', 'appleTouch' => '/uploads/branding/f.webp'],
            SiteBrand::favicon('/uploads/branding/f.webp'),
        );
        $this->assertSame('image/x-icon', SiteBrand::favicon('/images/afyoncan-favicon.ico')['type']);
        $this->assertSame('image/svg+xml', SiteBrand::favicon('/images/x.SVG')['type']);
        $this->assertSame('image/png', SiteBrand::favicon('/images/x.png')['type']);
        $this->assertNull(SiteBrand::favicon('/images/x.unknown')['type']);
    }

    public function test_the_company_specific_icons_are_not_served_at_the_web_root(): void
    {
        $public = dirname(__DIR__, 2).'/public';
        foreach (['favicon.ico', 'icon.png', 'apple-icon.png'] as $file) {
            $this->assertFileDoesNotExist("$public/$file");
        }
        $this->assertFileExists("$public/images/favicon-placeholder.svg");
    }
}
