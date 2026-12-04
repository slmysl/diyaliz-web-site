<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Center;
use App\Services\Api\AdminPermissionService;
use App\Support\LinkUrl;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class CenterController extends Controller
{
    public function __construct(private readonly AdminPermissionService $permissions) {}

    public function index(Request $r): JsonResponse
    {
        if (! $this->allowed($r, 'centers.view')) return $this->denied($r);

        return response()->json(['success' => true, 'centers' => Center::orderBy('sortOrder')->orderBy('createdAt')->get()]);
    }

    public function store(Request $r): JsonResponse
    {
        if (! $this->allowed($r, 'centers.create')) return $this->denied($r);
        if (! $this->origin($r)) return $this->error('Geçersiz istek kaynağı.', 403);
        $d = $r->json()->all();
        if (! is_array($d) || array_is_list($d)) return $this->error('Geçersiz istek.', 400);
        $data = $this->validated($d, true);
        if (is_string($data)) return $this->error($data, 400);
        $data['sortOrder'] = ((int) Center::max('sortOrder')) + 1;

        return response()->json(['success' => true, 'center' => Center::create($data)], 201);
    }

    public function update(Request $r, string $id): JsonResponse
    {
        if (! $this->allowed($r, 'centers.edit')) return $this->denied($r);
        if (! $this->origin($r)) return $this->error('Geçersiz istek kaynağı.', 403);
        $d = $r->json()->all();
        if (! is_array($d) || array_is_list($d) || $d === []) return $this->error('Güncellenecek alan bulunamadı.', 400);
        $data = $this->validated($d, false);
        if (is_string($data)) return $this->error($data, 400);
        if (! $data) return $this->error('Güncellenecek alan bulunamadı.', 400);
        $center = Center::find($id);
        if (! $center) return $this->error('Merkez bulunamadı.', 404);
        $center->update($data);

        return response()->json(['success' => true, 'center' => $center->fresh()]);
    }

    public function destroy(Request $r, string $id): JsonResponse
    {
        if (! $this->allowed($r, 'centers.delete')) return $this->denied($r);
        if (! $this->origin($r)) return $this->error('Geçersiz istek kaynağı.', 403);
        $center = Center::find($id);
        if (! $center) return $this->error('Merkez bulunamadı.', 404);
        $center->delete();

        return response()->json(['success' => true, 'message' => 'Merkez başarıyla silindi.']);
    }

    public function reorder(Request $r): JsonResponse
    {
        if (! $this->allowed($r, 'centers.edit')) return $this->denied($r);
        if (! $this->origin($r)) return $this->error('Geçersiz istek kaynağı.', 403);
        $d = $r->json()->all();
        $ids = is_array($d) ? ($d['ids'] ?? null) : null;
        if (! is_array($ids) || ! array_is_list($ids) || count($ids) !== count(array_unique($ids))) return $this->error('Sıralama listesi geçersiz.', 400);
        foreach ($ids as $id) if (! is_string($id)) return $this->error('Sıralama listesi geçersiz.', 400);
        $existing = Center::pluck('id')->all();
        if (count($existing) !== count($ids) || array_diff($existing, $ids) !== []) return $this->error('Sıralama listesi mevcut merkezlerle eşleşmiyor.', 400);
        DB::transaction(function () use ($ids): void {
            foreach ($ids as $i => $id) Center::where('id', $id)->update(['sortOrder' => $i + 1]);
        });

        return response()->json(['success' => true, 'centers' => Center::orderBy('sortOrder')->get()]);
    }

    /** @return array<string,mixed>|string Doğrulanmış alanlar ya da Türkçe hata metni. */
    private function validated(array $d, bool $full): array|string
    {
        $data = [];
        foreach (['name' => [120, 'Merkez adı 1 ile 120 karakter arasında olmalıdır.'], 'description' => [500, 'Açıklama 1 ile 500 karakter arasında olmalıdır.']] as $f => [$max, $msg]) {
            if (! array_key_exists($f, $d)) {
                if ($full) return $msg;
                continue;
            }
            if (! is_string($d[$f]) || trim($d[$f]) === '' || mb_strlen(trim($d[$f])) > $max) return $msg;
            $data[$f] = trim($d[$f]);
        }
        if (array_key_exists('linkUrl', $d)) {
            $u = $d['linkUrl'];
            if ($u === null || (is_string($u) && trim($u) === '')) {
                $data['linkUrl'] = null;
            } elseif (is_string($u) && LinkUrl::isValid(trim($u))) {
                $data['linkUrl'] = trim($u);
            } else {
                return 'Bağlantı http:// veya https:// ile başlayan geçerli bir adres olmalıdır.';
            }
        } elseif ($full) {
            $data['linkUrl'] = null;
        }

        return $data;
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
