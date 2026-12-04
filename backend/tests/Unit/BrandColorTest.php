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
        $this->assertSame('#383838', BrandColor::dark('#000000'));
    }
}
