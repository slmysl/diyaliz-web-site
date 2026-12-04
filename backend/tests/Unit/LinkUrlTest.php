<?php

namespace Tests\Unit;

use App\Support\LinkUrl;
use PHPUnit\Framework\TestCase;

class LinkUrlTest extends TestCase
{
    public function test_accepts_http_and_https(): void
    {
        foreach (['https://ornek.com', 'http://ornek.com/yol?a=1#x', 'HTTPS://Ornek.com'] as $u) {
            $this->assertTrue(LinkUrl::isValid($u), $u);
        }
    }

    public function test_rejects_unsafe(): void
    {
        foreach (['javascript:alert(1)', 'ornek.com', '//ornek.com', 'ftp://ornek.com', 'https://', 'https:///x', 'https://a b.com', '', 'https://ornek.com/' . str_repeat('a', 500)] as $u) {
            $this->assertFalse(LinkUrl::isValid($u), $u);
        }
        $this->assertFalse(LinkUrl::isValid(null));
        $this->assertFalse(LinkUrl::isValid(5));
    }
}
