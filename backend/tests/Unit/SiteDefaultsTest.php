<?php

namespace Tests\Unit;

use App\Services\HtmlSanitizer;
use App\Support\SiteDefaults;
use PHPUnit\Framework\TestCase;

class SiteDefaultsTest extends TestCase
{
    public function test_merge_null_contains_all_keys(): void
    {
        $merged = SiteDefaults::merge(null);

        foreach (array_keys(SiteDefaults::settings()) as $key) {
            $this->assertArrayHasKey($key, $merged);
        }
        $this->assertSame('Diyaliz Merkezi', $merged['siteName']);
        $this->assertSame('#0a3a82', $merged['brandColor']);
        $this->assertNull($merged['city']);
    }

    public function test_merge_fills_blank_and_keeps_given(): void
    {
        $merged = SiteDefaults::merge(['siteName' => '  ', 'heroTitle' => 'X']);

        $this->assertSame('Diyaliz Merkezi', $merged['siteName']);
        $this->assertSame('X', $merged['heroTitle']);
    }

    public function test_merge_incomplete_features_fall_back(): void
    {
        $merged = SiteDefaults::merge(['features' => [['title' => 'a', 'text' => 'b']]]);

        $this->assertCount(3, $merged['features']);
        $this->assertSame(SiteDefaults::settings()['features'], $merged['features']);
    }

    public function test_merge_malformed_or_associative_features_fall_back(): void
    {
        $default = SiteDefaults::settings()['features'];

        $this->assertSame($default, SiteDefaults::merge(['features' => [[], 'x', ['title' => '']]])['features']);
        $ok = ['title' => 'a', 'text' => 'b'];
        $this->assertSame($default, SiteDefaults::merge(['features' => ['x' => $ok, 'y' => $ok, 'z' => $ok]])['features']);
    }

    public function test_merge_keeps_valid_features(): void
    {
        $valid = [
            ['title' => 'A', 'text' => 'a'],
            ['title' => 'B', 'text' => 'b'],
            ['title' => 'C', 'text' => 'c'],
        ];

        $this->assertSame($valid, SiteDefaults::merge(['features' => $valid])['features']);
    }

    public function test_pages_keys(): void
    {
        $this->assertSame(['hakkimizda', 'misyon-vizyon', 'amac-hedefler'], array_keys(SiteDefaults::PAGES));
    }

    public function test_page_html_is_stable_under_sanitizer(): void
    {
        foreach (array_keys(SiteDefaults::PAGES) as $slug) {
            $html = SiteDefaults::page($slug)['bodyHtml'];
            $this->assertNotSame('', $html);
            $this->assertSame($html, (new HtmlSanitizer())->clean($html), $slug);
        }
    }

    public function test_no_default_mentions_afyon(): void
    {
        $all = [SiteDefaults::settings(), SiteDefaults::PAGES];
        foreach (array_keys(SiteDefaults::PAGES) as $slug) {
            $all[] = SiteDefaults::page($slug);
            $this->assertNull(SiteDefaults::page($slug)['imageUrl']);
        }

        $found = false;
        array_walk_recursive($all, function ($value) use (&$found): void {
            if (is_string($value) && stripos($value, 'afyon') !== false) {
                $found = true;
            }
        });
        $this->assertFalse($found);
    }
}
