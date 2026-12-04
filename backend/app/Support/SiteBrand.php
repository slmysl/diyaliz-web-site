<?php

namespace App\Support;

use App\Models\SiteSettings;
use Throwable;

/**
 * Yönetim paneli ve dışa aktarımlar için site adı ve logosu (veritabanı erişilemezse varsayılanlar).
 */
final class SiteBrand
{
    public const PLACEHOLDER_LOGO = '/images/logo-placeholder.svg';

    /** @return array{siteName:string,logoUrl:string} */
    public static function get(): array
    {
        try {
            $merged = SiteDefaults::merge(SiteSettings::find('main')?->toArray());
        } catch (Throwable) {
            $merged = SiteDefaults::merge(null);
        }
        $name = is_string($merged['siteName'] ?? null) && trim($merged['siteName']) !== '' ? $merged['siteName'] : SiteDefaults::settings()['siteName'];
        $logo = is_string($merged['logoUrl'] ?? null) && $merged['logoUrl'] !== '' ? $merged['logoUrl'] : self::PLACEHOLDER_LOGO;

        return ['siteName' => $name, 'logoUrl' => $logo];
    }
}
