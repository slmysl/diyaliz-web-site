<?php

namespace Tests\Unit;

use App\Support\SiteImagePath;
use PHPUnit\Framework\TestCase;

class SiteImagePathTest extends TestCase
{
    public function test_accepts_allowed_paths(): void
    {
        $this->assertTrue(SiteImagePath::isValid('/uploads/branding/' . str_repeat('a', 32) . '.webp'));
        $this->assertTrue(SiteImagePath::isValid('/images/afyoncan-logo.png'));
        $this->assertTrue(SiteImagePath::isValid('/images/logo-placeholder.svg'));
    }

    public function test_rejects_unsafe_paths(): void
    {
        foreach ([
            'https://evil.test/x.png', '//evil.test/x.png', '/uploads/blog/x.webp', '/images/', '/uploads/branding/',
            '/images/../secret.png', '/images//x.png', '/images/a b.png', '/images/a.png?x=1', '/images/a.png#f',
            '/images/a\b.png', '', 'images/x.png', '/images/' . str_repeat('a', 500),
        ] as $path) {
            $this->assertFalse(SiteImagePath::isValid($path), $path);
        }
        $this->assertFalse(SiteImagePath::isValid(null));
        $this->assertFalse(SiteImagePath::isValid(5));
    }
}
