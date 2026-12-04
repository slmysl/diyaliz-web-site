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

    public const PLACEHOLDER_FAVICON = '/images/favicon-placeholder.svg';

    private const ICON_TYPES = ['svg' => 'image/svg+xml', 'ico' => 'image/x-icon', 'png' => 'image/png', 'webp' => 'image/webp', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'gif' => 'image/gif'];

    /** @return array{siteName:string,logoUrl:string,faviconUrl:?string} */
    public static function get(): array
    {
        try {
            $merged = SiteDefaults::merge(SiteSettings::find('main')?->toArray());
        } catch (Throwable) {
            $merged = SiteDefaults::merge(null);
        }
        $name = is_string($merged['siteName'] ?? null) && trim($merged['siteName']) !== '' ? $merged['siteName'] : SiteDefaults::settings()['siteName'];
        $logo = is_string($merged['logoUrl'] ?? null) && $merged['logoUrl'] !== '' ? $merged['logoUrl'] : self::PLACEHOLDER_LOGO;

        $favicon = is_string($merged['faviconUrl'] ?? null) && trim($merged['faviconUrl']) !== '' ? $merged['faviconUrl'] : null;

        return ['siteName' => $name, 'logoUrl' => $logo, 'faviconUrl' => $favicon];
    }

    /**
     * Favicon bağlantıları: kayıtlı favicon yoksa tarafsız SVG yer tutucu, apple-touch-icon yalnızca kayıtlıysa.
     *
     * @return array{href:string,type:?string,appleTouch:?string}
     */
    public static function favicon(?string $faviconUrl): array
    {
        $url = is_string($faviconUrl) ? trim($faviconUrl) : '';
        $href = $url !== '' ? $url : self::PLACEHOLDER_FAVICON;
        $ext = strtolower(pathinfo((string) parse_url($href, PHP_URL_PATH), PATHINFO_EXTENSION));

        return ['href' => $href, 'type' => self::ICON_TYPES[$ext] ?? null, 'appleTouch' => $url !== '' ? $url : null];
    }
}
