<?php

namespace App\Support;

/**
 * Logo, hero ve favicon için izin verilen görsel yolları.
 * Yüklenen görseller MediaUploadService tarafından /uploads/branding/ altında sunulur.
 */
final class SiteImagePath
{
    public const PREFIXES = ['/uploads/branding/', '/images/'];

    public static function isValid(mixed $path): bool
    {
        if (! is_string($path) || $path === '' || strlen($path) > 500) {
            return false;
        }
        if (str_contains($path, '..') || str_contains(substr($path, 1), '//') || preg_match('/[\s?#\x5c]/u', $path)) {
            return false;
        }
        foreach (self::PREFIXES as $prefix) {
            if (str_starts_with($path, $prefix) && strlen($path) > strlen($prefix)) {
                return true;
            }
        }

        return false;
    }
}
