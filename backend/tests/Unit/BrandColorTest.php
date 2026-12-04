<?php

namespace Tests\Unit;

use App\Support\BrandColor;
use PHPUnit\Framework\TestCase;

class BrandColorTest extends TestCase
{
    public function test_normalize_accepts_six_digit_hex_and_lowercases(): void
    {
        $this->assertSame('#0a3a82', BrandColor::normalize('#0A3A82'));
    }

    public function test_normalize_rejects_invalid_values(): void
    {
        foreach (['#fff', 'red', '#12345g', '', null] as $value) {
            $this->assertNull(BrandColor::normalize($value));
        }
    }

    public function test_constants(): void
    {
        $this->assertSame('#0a3a82', BrandColor::DEFAULT);
        $this->assertSame(4.5, BrandColor::MIN_CONTRAST);
    }

    public function test_contrast_on_white(): void
    {
        $this->assertGreaterThan(4.5, BrandColor::contrastOnWhite('#0a3a82'));
        $this->assertLessThan(4.5, BrandColor::contrastOnWhite('#ffff00'));
        $this->assertEqualsWithDelta(21.0, BrandColor::contrastOnWhite('#000000'), 0.01);
    }

    public function test_dark_shade(): void
    {
        $dark = BrandColor::dark('#0a3a82');
        $this->assertMatchesRegularExpression('/^#[0-9a-f]{6}$/', $dark);
        $this->assertGreaterThan(BrandColor::contrastOnWhite('#0a3a82'), BrandColor::contrastOnWhite($dark));
        $grey = sprintf('#%1$02x%1$02x%1$02x', round(0.12 * 255));
        $this->assertSame($grey, BrandColor::dark('#000000'));
        $this->assertSame('#1f1f1f', BrandColor::dark('#000000'));
    }

    public function test_dark_shade_of_default_matches_live_site_navy(): void
    {
        $this->assertSame('#071d35', BrandColor::dark(BrandColor::DEFAULT));
        $this->assertSame('#071d35', BrandColor::dark('#0A3A82'));
    }

    public function test_dark_shade_of_chromatic_color_uses_lightness_012(): void
    {
        $this->assertSame('#310c25', BrandColor::dark('#7a1f5c'));
        $this->assertSame('#3d0000', BrandColor::dark('#ff0000'));
        foreach (['#7a1f5c', '#ff0000', '#2a7f62'] as $color) {
            $this->assertGreaterThan(BrandColor::contrastOnWhite($color), BrandColor::contrastOnWhite(BrandColor::dark($color)));
        }
    }
}
