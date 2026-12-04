<?php

namespace App\Support;

class BrandColor
{
    public const DEFAULT = '#0a3a82';

    public const MIN_CONTRAST = 4.5;

    /** Koyu tonun HSL açıklığı (canlı sitedeki lacivert #071d35'in açıklığına yakın). */
    private const DARK_LIGHTNESS = 0.12;

    /**
     * Varsayılan rengin koyu tonu: mevcut canlı sitede her yerde kullanılan lacivert.
     * HSL formülü #041939 verir; varsayılan renkli kurulumların piksel piksel aynı kalması için sabitlenir.
     */
    private const DEFAULT_DARK = '#071d35';

    public static function normalize(?string $hex): ?string
    {
        if ($hex === null || ! preg_match('/^#[0-9a-fA-F]{6}$/', $hex)) {
            return null;
        }

        return strtolower($hex);
    }

    public static function dark(string $hex): string
    {
        if (strtolower($hex) === self::DEFAULT) {
            return self::DEFAULT_DARK;
        }

        [$r, $g, $b] = self::rgb($hex);
        $r /= 255;
        $g /= 255;
        $b /= 255;

        $max = max($r, $g, $b);
        $min = min($r, $g, $b);
        $l = ($max + $min) / 2;
        $d = $max - $min;
        $h = 0.0;
        $s = 0.0;

        if ($d > 0) {
            $s = $d / (1 - abs(2 * $l - 1));
            $h = match ($max) {
                $r => fmod(($g - $b) / $d, 6),
                $g => ($b - $r) / $d + 2,
                default => ($r - $g) / $d + 4,
            };
            $h *= 60;
            if ($h < 0) {
                $h += 360;
            }
        }

        $l = self::DARK_LIGHTNESS;
        $c = (1 - abs(2 * $l - 1)) * $s;
        $x = $c * (1 - abs(fmod($h / 60, 2) - 1));
        $m = $l - $c / 2;

        [$r, $g, $b] = match (true) {
            $h < 60 => [$c, $x, 0],
            $h < 120 => [$x, $c, 0],
            $h < 180 => [0, $c, $x],
            $h < 240 => [0, $x, $c],
            $h < 300 => [$x, 0, $c],
            default => [$c, 0, $x],
        };

        return sprintf('#%02x%02x%02x', round(($r + $m) * 255), round(($g + $m) * 255), round(($b + $m) * 255));
    }

    public static function contrastOnWhite(string $hex): float
    {
        $lum = 0.0;
        foreach ([0.2126, 0.7152, 0.0722] as $i => $weight) {
            $c = self::rgb($hex)[$i] / 255;
            $lum += $weight * ($c <= 0.03928 ? $c / 12.92 : (($c + 0.055) / 1.055) ** 2.4);
        }

        return 1.05 / ($lum + 0.05);
    }

    /** @return array{int, int, int} */
    private static function rgb(string $hex): array
    {
        return [hexdec(substr($hex, 1, 2)), hexdec(substr($hex, 3, 2)), hexdec(substr($hex, 5, 2))];
    }
}
