<?php

namespace Tests\Unit;

use App\Services\HtmlSanitizer;
use PHPUnit\Framework\TestCase;

class HtmlSanitizerTest extends TestCase
{
    protected function sanitizer(): HtmlSanitizer
    {
        return new HtmlSanitizer();
    }

    private function clean(string $html): string
    {
        return $this->sanitizer()->clean($html);
    }

    public function test_keeps_allowed_formatting(): void
    {
        $out = $this->clean('<h2>Başlık</h2><p><strong>Kalın</strong> <em>İtalik</em></p><ul><li>Bir</li></ul><blockquote>Söz</blockquote><hr>');
        foreach (['<h2>Başlık</h2>', '<p><strong>Kalın</strong> <em>İtalik</em></p>', '<ul><li>Bir</li></ul>', '<blockquote>Söz</blockquote>', '<hr>'] as $part) {
            $this->assertStringContainsString($part, $out);
        }
    }

    public function test_removes_script_and_iframe_with_content(): void
    {
        $out = $this->clean('<p>a</p><script>alert(1)</script><iframe src="x"></iframe>');
        $this->assertSame('<p>a</p>', $out);
        $this->assertStringNotContainsString('alert', $out);
    }

    public function test_strips_event_handlers_and_unknown_attributes(): void
    {
        $this->assertSame('<p>t</p>', $this->clean('<p onclick="x" class="c" id="i">t</p>'));
    }

    public function test_unwraps_disallowed_tags_keeping_text(): void
    {
        $out = $this->clean('<div><span>Türkçe ĞÜŞİÖÇ</span></div>');
        $this->assertStringContainsString('Türkçe ĞÜŞİÖÇ', $out);
        $this->assertStringNotContainsString('<div', $out);
        $this->assertStringNotContainsString('<span', $out);
    }

    public function test_links_allow_safe_schemes_only(): void
    {
        foreach (['javascript:alert(1)', 'data:text/html,x', '  JaVaScRiPt:x'] as $bad) {
            $out = $this->clean('<a href="'.$bad.'">metin</a>');
            $this->assertStringNotContainsString('href', $out);
            $this->assertStringContainsString('metin', $out);
        }
        foreach (['https://ornek.com', 'mailto:a@b.c', 'tel:+90', '/iletisim'] as $good) {
            $out = $this->clean('<a href="'.$good.'">m</a>');
            $this->assertStringContainsString('href="'.$good.'"', $out);
            $this->assertStringContainsString('rel="noopener noreferrer"', $out);
        }
        $this->assertStringContainsString('target="_blank"', $this->clean('<a href="/x" target="_blank">m</a>'));
        $this->assertStringNotContainsString('target', $this->clean('<a href="/x" target="_top">m</a>'));
    }

    public function test_rejects_protocol_relative_and_backslash_hrefs(): void
    {
        // Tarayıcılar "\" karakterini "/" sayar, sekme/satır sonunu URL'den siler: hepsi //evil.com olur.
        foreach (['//evil.com', '/\\evil.com', '/\\/evil.com', "/\t/evil.com", "/\n/evil.com"] as $bad) {
            $out = $this->clean('<a href="'.$bad.'">metin</a>');
            $this->assertStringNotContainsString('href', $out, $bad);
            $this->assertStringContainsString('metin', $out);
        }
        $this->assertStringContainsString('href="/a\b"', $this->clean('<a href="/a\b">m</a>'));
    }

    public function test_keeps_only_text_align_style(): void
    {
        $this->assertStringContainsString('<p style="text-align:center">x</p>', $this->clean('<p style="text-align: center; color:red">x</p>'));
        $this->assertSame('<p>x</p>', $this->clean('<p style="position:fixed">x</p>'));
        $this->assertStringContainsString('style="text-align:justify"', $this->clean('<h2 style="text-align:justify">x</h2>'));
    }

    public function test_svg_and_img_removed(): void
    {
        $out = $this->clean('<img src=x onerror=alert(1)><svg onload=alert(1)><circle/></svg>');
        foreach (['<img', '<svg', 'onerror', 'onload'] as $bad) {
            $this->assertStringNotContainsString($bad, $out);
        }
    }

    public function test_empty_and_plain_text(): void
    {
        $this->assertSame('', $this->clean(''));
        $this->assertSame('düz metin', $this->clean('düz metin'));
    }
}
