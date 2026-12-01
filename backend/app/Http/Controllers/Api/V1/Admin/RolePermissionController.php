<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AdminRole;
use App\Http\Controllers\Controller;
use App\Models\AdminRolePermission;
use App\Models\AdminUser;
use App\Services\Api\AdminPermissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class RolePermissionController extends Controller
{
    public function index(Request $r): JsonResponse
    {
        if (! $this->isSuperAdmin($r)) return $this->denied($r);
        $result = [];
        foreach ([AdminRole::ADMIN, AdminRole::EDITOR] as $role) {
            $stored = AdminRolePermission::where('role', $role->value)->value('permissions');
            $result[$role->value] = $this->normalize(is_array($stored) ? $stored : []);
        }
        return response()->json(['success' => true, 'permissions' => $result])->header('Cache-Control', 'no-store, max-age=0');
    }

    public function update(Request $r): JsonResponse
    {
        if (! $this->isSuperAdmin($r)) return $this->denied($r);
        if (! $this->hasSameOrigin($r)) return response()->json(['success' => false, 'error' => 'Geçersiz istek kaynağı.'], 403);
        $body = $r->json()->all();
        if (! is_string($body['role'] ?? null) || ! is_array($body['permissions'] ?? null)) return response()->json(['success' => false, 'error' => 'İzin bilgileri geçersiz.'], 400);
        $role = AdminRole::tryFrom($body['role']);
        if (! in_array($role, [AdminRole::ADMIN, AdminRole::EDITOR], true)) return response()->json(['success' => false, 'error' => 'İzin bilgileri geçersiz.'], 400);
        $permissions = $this->normalize($body['permissions']);
        $record = AdminRolePermission::updateOrCreate(['role' => $role], ['permissions' => $permissions]);
        return response()->json(['success' => true, 'message' => 'İzinler kaydedildi.', 'permissions' => $record->permissions])->header('Cache-Control', 'no-store, max-age=0');
    }

    private function hasSameOrigin(Request $r): bool
    {
        $origin = $r->header('Origin');
        $host = $r->header('X-Forwarded-Host') ?: $r->header('Host');
        if (! $origin || ! $host) {
            return false;
        }
        try {
            $scheme = strtolower((string) parse_url($origin, PHP_URL_SCHEME));
            $originHost = parse_url($origin, PHP_URL_HOST);
            $originPort = parse_url($origin, PHP_URL_PORT);
            $defaultPort = $scheme === 'https' ? 443 : 80;
            $hostWithoutPort = preg_replace('/:\d+$/', '', $host);
            $hostPort = preg_match('/:(\d+)$/', $host, $matches)
                ? (int) $matches[1]
                : $defaultPort;
            return in_array($scheme, ['http', 'https'], true)
                && $scheme === strtolower($r->getScheme())
                && $originHost !== null
                && strcasecmp((string) $originHost, $hostWithoutPort) === 0
                && ($originPort ?? $defaultPort) === $hostPort;
        } catch (\Throwable) {
            return false;
        }
    }

    private function normalize(array $source): array
    {
        $result = [];
        foreach (AdminPermissionService::PERMISSIONS as $permission) $result[$permission] = ($source[$permission] ?? false) === true;
        return $result;
    }

    private function isSuperAdmin(Request $r): bool { $u = $r->user(); return $u instanceof AdminUser && $u->isActive && $u->role === AdminRole::SUPER_ADMIN; }
    private function denied(Request $r): JsonResponse { return response()->json(['success' => false, 'error' => 'Bu işlem için Süper Yönetici yetkisi gerekir.'], $r->user() ? 403 : 401); }
}
