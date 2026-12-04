<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Diagram;
use App\Services\Api\AdminPermissionService;
use App\Services\DiagramValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

final class DiagramController extends Controller
{
    public function __construct(
        private readonly AdminPermissionService $permissions,
        private readonly DiagramValidator $validator,
    ) {}

    public function index(Request $r): JsonResponse
    {
        if (! $this->allowed($r, 'diagrams.view')) return $this->denied($r);

        $diagrams = Diagram::orderBy('slug')->get()->map(fn (Diagram $d) => $this->present($d))->values();

        return response()->json(['success' => true, 'diagrams' => $diagrams])->header('Cache-Control', 'no-store, max-age=0');
    }

    public function update(Request $r, string $slug): JsonResponse
    {
        if (! $this->allowed($r, 'diagrams.edit')) return $this->denied($r);
        if (! $this->origin($r)) return $this->error('Geçersiz istek kaynağı.', 403);

        $diagram = Diagram::where('slug', $slug)->first();
        if (! $diagram) return $this->error('Şema bulunamadı.', 404);

        try {
            $data = $this->validator->validate($r->json()->all());
        } catch (InvalidArgumentException $e) {
            return $this->error($e->getMessage(), 400);
        }

        $diagram->update($data);

        return response()->json(['success' => true, 'diagram' => $this->present($diagram->fresh())]);
    }

    private function present(Diagram $d): array
    {
        return [
            'slug' => $d->slug,
            'title' => $d->title,
            'orientation' => $d->orientation,
            'root' => $d->root,
            'updatedAt' => $d->updatedAt,
        ];
    }

    private function allowed(Request $r, string $p): bool { $u = $r->user(); return $u !== null && $u->isActive && $this->permissions->allows($u, $p); }

    private function denied(Request $r): JsonResponse { return $this->error($r->user() ? 'Bu işlem için yetkiniz yok.' : 'Oturum açmanız gerekiyor.', $r->user() ? 403 : 401); }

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
        if (! is_int($originPort) || $originPort < 1 || $originPort > 65535 || (! is_int($requestPort) && ! (is_string($requestPort) && ctype_digit($requestPort)))) return false;
        $requestPort = (int) $requestPort;
        return $requestPort >= 1 && $requestPort <= 65535 && $originPort === $requestPort;
    }

    private function error(string $e, int $s): JsonResponse { return response()->json(['success' => false, 'error' => $e], $s); }
}
