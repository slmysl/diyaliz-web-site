<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSettings;
use App\Services\Api\AdminPermissionService;
use App\Support\BrandColor;
use App\Support\SiteDefaults;
use App\Support\SiteImagePath;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SiteSettingsController extends Controller
{
    public function __construct(private readonly AdminPermissionService $permissions) {}
    public function show(Request $r): JsonResponse
    {
        if (! $this->allowed($r, 'site-settings.view')) return $this->denied($r);

        return response()->json(['success' => true, 'settings' => $this->payload(SiteSettings::find('main'))]);
    }
    private function payload(?SiteSettings $stored): array
    {
        return ['id' => 'main'] + SiteDefaults::merge($stored?->toArray()) + [
            'phone' => $stored?->phone, 'email' => $stored?->email, 'address' => $stored?->address,
            'mapUrl' => $stored?->mapUrl, 'workingHours' => $stored?->workingHours, 'updatedAt' => $stored?->updatedAt,
        ];
    }
    public function update(Request $r): JsonResponse
    {
        if (! $this->allowed($r, 'site-settings.edit')) return $this->denied($r);
        if (! $this->origin($r)) return $this->error('Geçersiz istek kaynağı.', 403);

        $data = $r->json()->all();
        if (! is_array($data) || array_is_list($data)) return $this->error('Geçersiz ayar verisi.', 400);
        $limits = ['siteName' => 150, 'phone' => 50, 'email' => 254, 'address' => 1000, 'mapUrl' => 2000, 'workingHours' => 2000];
        $output = [];
        foreach ($limits as $field => $max) {
            if (! array_key_exists($field, $data) && $field !== 'siteName') continue;
            $value = $data[$field] ?? null;
            if ($field === 'siteName' && (! is_string($value) || trim($value) === '')) return $this->error('Site adı zorunludur.', 400);
            if ($value !== null && ! is_string($value)) return $this->error('Site ayarı geçersiz.', 400);
            $value = is_string($value) ? trim($value) : null;
            if ($value !== null && mb_strlen($value) > $max) return $this->error('Site ayarı çok uzun.', 400);
            $output[$field] = $value ?: null;
        }

        if (empty($output['siteName'])) return $this->error('Site adı zorunludur.', 400);
        if (! empty($output['email']) && ! filter_var($output['email'], FILTER_VALIDATE_EMAIL)) return $this->error('E-posta adresi geçersiz.', 400);
        if (! empty($output['mapUrl']) && ! $this->isSafeMapUrl($output['mapUrl'])) return $this->error('Harita bağlantısı geçersiz.', 400);

        $extra = $this->brandingFields($data);
        if ($extra instanceof JsonResponse) return $extra;
        $output += $extra;

        $settings = SiteSettings::updateOrCreate(['id' => 'main'], $output);
        return response()->json(['success' => true, 'message' => 'Site ayarları başarıyla kaydedildi.', 'settings' => $this->payload($settings)]);
    }

    /** @return array<string,mixed>|JsonResponse */
    private function brandingFields(array $data): array|JsonResponse
    {
        $out = [];
        $limits = ['city' => 80, 'seoDescription' => 300, 'heroEyebrow' => 120, 'heroTitle' => 160, 'heroText' => 500, 'centersIntro' => 500];
        foreach ($limits as $field => $max) {
            if (! array_key_exists($field, $data)) continue;
            $v = $data[$field];
            if ($v !== null && ! is_string($v)) return $this->error('Site ayarı geçersiz.', 400);
            $v = is_string($v) ? trim($v) : null;
            if ($v !== null && mb_strlen($v) > $max) return $this->error('Site ayarı çok uzun.', 400);
            $out[$field] = $v === '' ? null : $v;
        }
        foreach (['logoUrl', 'heroImageUrl', 'faviconUrl'] as $field) {
            if (! array_key_exists($field, $data)) continue;
            $v = $data[$field];
            if ($v !== null && ! is_string($v)) return $this->error('Görsel yolu geçersiz.', 400);
            $v = is_string($v) ? trim($v) : null;
            if ($v === '') $v = null;
            if ($v !== null && ! SiteImagePath::isValid($v)) return $this->error('Görsel yolu geçersiz.', 400);
            $out[$field] = $v;
        }
        if (array_key_exists('brandColor', $data)) {
            $v = $data['brandColor'];
            if ($v !== null && ! is_string($v)) return $this->error('Marka rengi geçersiz.', 400);
            $v = is_string($v) ? trim($v) : null;
            if ($v === null || $v === '') {
                $out['brandColor'] = null;
            } else {
                $color = BrandColor::normalize($v);
                if ($color === null) return $this->error('Marka rengi geçersiz. #rrggbb biçiminde girin.', 400);
                if (BrandColor::contrastOnWhite($color) < BrandColor::MIN_CONTRAST) return $this->error('Seçilen renk beyaz zemin üzerinde okunaklı değil. Daha koyu bir renk seçin.', 400);
                $out['brandColor'] = $color;
            }
        }
        if (array_key_exists('features', $data)) {
            $v = $data['features'];
            if ($v !== null) {
                if (! SiteDefaults::validFeatures($v)) return $this->error('Öne çıkan alanlar tam 3 öğe olmalı; her öğenin başlığı (en çok 80) ve metni (en çok 300 karakter) dolu olmalıdır.', 400);
                $v = array_map(fn (array $i) => ['title' => trim($i['title']), 'text' => trim($i['text'])], $v);
            }
            $out['features'] = $v;
        }
        return $out;
    }
    private function isSafeMapUrl(string $url): bool
    {
        $parts = parse_url($url);
        return is_array($parts)
            && in_array(strtolower((string) ($parts['scheme'] ?? '')), ['http', 'https'], true)
            && filter_var($url, FILTER_VALIDATE_URL) !== false;
    }
    private function allowed(Request $r,string $p):bool{$u=$r->user();return $u!==null&&$u->isActive&&$this->permissions->allows($u,$p);}private function denied(Request $r):JsonResponse{return $this->error($r->user()?'Bu işlem için yetkiniz yok.':'Oturum açmanız gerekiyor.',$r->user()?403:401);}
    private function origin(Request $r): bool
    {
        $origin = $r->headers->get('Origin'); $hostHeader = $r->headers->get('Host');
        if (! is_string($origin) || $origin === '' || trim($origin) !== $origin || ! is_string($hostHeader) || trim($hostHeader) === '') return false;
        try { $parts = parse_url($origin); } catch (\Throwable) { return false; }
        if (! is_array($parts) || ! isset($parts['scheme'], $parts['host']) || ! is_string($parts['scheme']) || ! is_string($parts['host'])
            || (array_key_exists('port', $parts) && ! is_int($parts['port'])) || array_key_exists('user', $parts) || array_key_exists('pass', $parts)
            || array_key_exists('path', $parts) || array_key_exists('query', $parts) || array_key_exists('fragment', $parts)) return false;
        $originScheme = strtolower($parts['scheme']); $requestScheme = strtolower($r->getScheme());
        if (! in_array($originScheme, ['http', 'https'], true) || ! in_array($requestScheme, ['http', 'https'], true) || $originScheme !== $requestScheme) return false;
        try { $requestHost = $r->getHost(); $requestPort = $r->getPort(); } catch (\Throwable) { return false; }
        if ($requestHost === '' || strcasecmp($parts['host'], $requestHost) !== 0) return false;
        $originPort = $parts['port'] ?? ($originScheme === 'https' ? 443 : 80);
        if (! is_int($originPort) || $originPort < 1 || $originPort > 65535 || (! is_int($requestPort) && !(is_string($requestPort) && ctype_digit($requestPort)))) return false;
        $requestPort = (int) $requestPort;
        return $requestPort >= 1 && $requestPort <= 65535 && $originPort === $requestPort;
    }
    private function error(string $e,int $s):JsonResponse{return response()->json(['success'=>false,'error'=>$e],$s);}
}
