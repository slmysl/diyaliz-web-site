<?php

namespace Tests\Unit;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class AfyoncanBackfillConditionTest extends TestCase
{
    private function migration(): object
    {
        return require dirname(__DIR__, 2).'/database/migrations/2026_12_04_000004_backfill_afyoncan_content.php';
    }

    public function test_content_sets_the_moved_afyoncan_favicon(): void
    {
        $url = $this->migration()::content()['settings']['faviconUrl'] ?? null;

        $this->assertSame('/images/afyoncan-favicon.ico', $url);
        $this->assertFileExists(dirname(__DIR__, 2).'/public'.$url);
        $this->assertTrue(\App\Support\SiteImagePath::isValid($url));
    }

    #[DataProvider('cases')]
    public function test_should_backfill(?string $name, bool $row, ?string $url, bool $expected): void
    {
        $this->assertSame($expected, $this->migration()::shouldBackfill($name, $row, $url));
    }

    public static function cases(): array
    {
        $n = 'Afyon Can Diyaliz';

        return [
            'exact host' => [null, false, 'https://afyoncandiyaliz.com', true],
            'www host' => [null, false, 'https://www.afyoncandiyaliz.com', true],
            'scheme-less' => [null, false, 'afyoncandiyaliz.com', true],
            'scheme-less www' => [null, false, 'www.afyoncandiyaliz.com/x', true],
            'uppercase' => [null, false, 'HTTPS://WWW.AfyonCanDiyaliz.COM', true],
            'lookalike' => [null, false, 'https://notafyoncandiyaliz.com', false],
            'suffix trick' => [null, false, 'https://afyoncandiyaliz.com.evil.test', false],
            'empty' => [null, false, '', false],
            'null' => [null, false, null, false],
            'row afyon' => [$n, true, 'https://baska.example', true],
            'row other' => ['Başka', true, 'https://baska.example', false],
            'row other, afyon url' => ['Başka', true, 'https://afyoncandiyaliz.com', true],
            'row other, afyon www url' => ['Başka', true, 'https://www.afyoncandiyaliz.com', true],
            'row null name, afyon url' => [null, true, 'https://afyoncandiyaliz.com', true],
            'row null name, other url' => [null, true, 'https://baska.example', false],
            'row other, lookalike url' => ['Başka', true, 'https://notafyoncandiyaliz.com', false],
            'row other, suffix trick' => ['Başka', true, 'https://afyoncandiyaliz.com.evil.test', false],
            'row other, empty url' => ['Başka', true, '', false],
            'row lookalike name' => ['Afyon Can Diyaliz ', true, 'https://baska.example', false],
        ];
    }
}
