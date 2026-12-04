<?php

namespace App\Support;

/**
 * Merkez bağlantıları için yalnızca http/https adreslerine izin verir.
 */
final class LinkUrl
{
    public static function isValid(mixed $url): bool
    {
        if (! is_string($url) || $url === '' || strlen($url) > 500 || preg_match('/\s/u', $url)) {
            return false;
        }
        $parts = parse_url($url);
        if (! is_array($parts) || ! isset($parts['scheme'], $parts['host']) || $parts['host'] === '') {
            return false;
        }

        return in_array(strtolower($parts['scheme']), ['http', 'https'], true);
    }
}
