<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Page;
use App\Services\Api\AdminPermissionService;
use App\Services\HtmlSanitizer;
use App\Support\SiteDefaults;
use App\Support\SiteImagePath;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class PageController extends Controller
{
    public function __construct(private readonly AdminPermissionService $permissions, private readonly HtmlSanitizer $sanitizer) {}

    public function index(Request $r): JsonResponse
    {
        if (! $this->allowed($r, 'pages.view')) return $this->denied($r);
        $stored = Page::whereIn('slug', array_keys(SiteDefaults::PAGES))->get()->keyBy('slug');
        $pages = [];
        foreach (array_keys(SiteDefaults::PAGES) as $slug) {
            $row = $stored->get($slug);
            $d = $row ? [
                'title' => $row->title, 'intro' => $row->intro, 'bodyHtml' => $row->bodyHtml, 'imageUrl' => $row->imageUrl,
            ] : SiteDefaults::page($slug);
            $pages[] = ['slug' => $slug, 'title' => $d['title'], 'intro' => $d['intro'], 'bodyHtml' => $d['bodyHtml'], 'imageUrl' => $d['imageUrl'], 'updatedAt' => $row?->updatedAt];
        }

        return response()->json(['success' => true, 'pages' => $pages]);
    }

    public function update(Request $r, string $slug): JsonResponse
    {
        if (! $this->allowed($r, 'pages.edit')) return $this->denied($r);
        if (! $this->origin($r)) return $this->error('Geçersiz istek kaynağı.', 403);
        if (! array_key_exists($slug, SiteDefaults::PAGES)) return $this->error('Sayfa bulunamadı.', 404);
        $d = $r->json()->all();
        if (! is_array($d) || array_is_list($d)) return $this->error('Geçersiz istek.', 400);
        $title = $d['title'] ?? null;
        if (! is_string($title) || trim($title) === '' || mb_strlen(trim($title)) > 120) return $this->error('Sayfa başlığı 1 ile 120 karakter arasında olmalıdır.', 400);
        $intro = $d['intro'] ?? null;
        if ($intro !== null && (! is_string($intro) || mb_strlen($intro) > 500)) return $this->error('Giriş metni en fazla 500 karakter olabilir.', 400);
        $body = $d['bodyHtml'] ?? null;
        if (! is_string($body) || mb_strlen($body) > 100000) return $this->error('Sayfa içeriği geçersiz veya çok uzun.', 400);
        $image = $d['imageUrl'] ?? null;
        if ($image !== null && ! SiteImagePath::isValid($image, SiteImagePath::PAGE_PREFIXES)) return $this->error('Görsel yolu geçersiz.', 400);

        $page = Page::updateOrCreate(['slug' => $slug], [
            'title' => trim($title),
            'intro' => ($intro === null || trim($intro) === '') ? null : trim($intro),
            'bodyHtml' => $this->sanitizer->clean($body),
            'imageUrl' => $image,
        ]);

        return response()->json(['success' => true, 'page' => [
            'slug' => $slug, 'title' => $page->title, 'intro' => $page->intro, 'bodyHtml' => $page->bodyHtml, 'imageUrl' => $page->imageUrl, 'updatedAt' => $page->updatedAt,
        ]]);
    }

    private function allowed(Request $r,string $p):bool{$u=$r->user();return $u!==null&&$u->isActive&&$this->permissions->allows($u,$p);}
    private function denied(Request $r):JsonResponse{return $this->error($r->user()?'Bu işlem için yetkiniz yok.':'Oturum açmanız gerekiyor.',$r->user()?403:401);}
    private function origin(Request $r): bool
    {
        $origin = $r->headers->get('Origin');
        $hostHeader = $r->headers->get('Host');
        if (! is_string($origin) || $origin === '' || trim($origin) !== $origin
            || ! is_string($hostHeader) || trim($hostHeader) === '') return false;
        try { $parts = parse_url($origin); } catch (\Throwable) { return false; }
        if (! is_array($parts) || ! isset($parts['scheme'], $parts['host'])
            || ! is_string($parts['scheme']) || ! is_string($parts['host'])
            || (array_key_exists('port', $parts) && ! is_int($parts['port']))
            || array_key_exists('user', $parts) || array_key_exists('pass', $parts)
            || array_key_exists('path', $parts) || array_key_exists('query', $parts)
            || array_key_exists('fragment', $parts)) return false;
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
