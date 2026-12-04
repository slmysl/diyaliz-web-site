<?php

namespace Tests\Unit;

use App\Services\HtmlSanitizer;
use App\Support\SiteDefaults;

/**
 * HtmlSanitizerTest'teki tüm durumları PHP < 8.4 yolu (\DOMDocument) ile çalıştırır.
 */
class HtmlSanitizerLegacyParserTest extends HtmlSanitizerTest
{
    protected function sanitizer(): HtmlSanitizer
    {
        return new class extends HtmlSanitizer
        {
            public bool $legacyUsed = false;

            protected function useModernParser(): bool
            {
                $this->legacyUsed = true;

                return false;
            }
        };
    }

    public function test_legacy_parser_is_actually_used(): void
    {
        $sanitizer = $this->sanitizer();
        $sanitizer->clean('<p>x</p>');

        $this->assertTrue($sanitizer->legacyUsed);
    }

    public function test_legacy_output_matches_modern_output(): void
    {
        $samples = [
            '<p>Çağrı ışığı ĞÜŞİÖÇ ğüşıöç — “tırnak” €</p>',
            '<p>a &amp; b &lt; c</p><p>3 &gt; 2</p>',
            '<h2 style="text-align:center">Başlık</h2><ul><li>Bir</li><li>İki</li></ul>',
            '<p><a href="https://ornek.com/?a=1&amp;b=2" target="_blank">bağlantı</a></p>',
            '<div><span>sarılmış</span></div><!-- yorum --><p>son</p>',
            'düz metin',
        ];
        foreach (array_keys(SiteDefaults::PAGES) as $slug) {
            $samples[] = SiteDefaults::page($slug)['bodyHtml'];
        }

        foreach ($samples as $html) {
            $this->assertSame((new HtmlSanitizer())->clean($html), $this->sanitizer()->clean($html), $html);
        }
    }
}
