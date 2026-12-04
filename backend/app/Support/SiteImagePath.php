<?php

namespace App\Support;

/**
 * Logo, hero ve favicon için izin verilen görsel yolları.
 * Yüklenen görseller MediaUploadService tarafından /uploads/branding/ altında sunulur.
 */
final class SiteImagePath
{
    public const PREFIXES = ['/uploads/branding/', '/images/'];

    public const PAGE_PREFIXES = ['/uploads/pages/', '/images/'];

    public static function isValid(mixed $path, array $prefixes = self::PREFIXES): bool
    {
        if (! is_string($path) || $path === '' || strlen($path) > 500) {
            return false;
        }
        if (str_contains($path, '..') || str_contains(substr($path, 1), '//') || preg_match('/[\s?#\x5c]/u', $path)) {
            return false;
        }
        foreach ($prefixes as $prefix) {
            if (str_starts_with($path, $prefix) && strlen($path) > strlen($prefix)) {
                return true;
            }
        }

        return false;
    }
}
