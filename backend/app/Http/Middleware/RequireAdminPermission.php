<?php

namespace App\Http\Middleware;

use App\Models\AdminUser;
use App\Services\Api\AdminPermissionService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class RequireAdminPermission
{
    public function __construct(private readonly AdminPermissionService $permissions)
    {
    }

    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $admin = $request->user();
        if (! $admin instanceof AdminUser || ! $admin->isActive) {
            return response()->json(['success' => false, 'error' => 'Oturum bulunamadı.'], 401);
        }
        if (! $this->permissions->allows($admin, $permission)) {
            return response()->json(['success' => false, 'error' => 'Bu işlem için yetkiniz yok.'], 403);
        }

        return $next($request);
    }
}
