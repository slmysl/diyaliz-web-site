<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AdminRole;
use App\Http\Controllers\Controller;
use App\Models\AdminRolePermission;
use App\Models\AdminUser;
use App\Services\Api\AdminPermissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class MyPermissionsController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $admin = $request->user();

        if (! $admin instanceof AdminUser || ! $admin->isActive) {
            return response()->json(['success' => false, 'error' => 'Oturum bulunamadı.'], 401);
        }

        if ($admin->role === AdminRole::SUPER_ADMIN) {
            $permissions = array_fill_keys(AdminPermissionService::PERMISSIONS, true);
        } else {
            $stored = AdminRolePermission::query()
                ->where('role', $admin->role->value)
                ->value('permissions');

            $stored = is_array($stored) ? $stored : [];
            $permissions = [];

            foreach (AdminPermissionService::PERMISSIONS as $permission) {
                $permissions[$permission] = ($stored[$permission] ?? false) === true;
            }
        }

        return response()->json([
            'success' => true,
            'role' => $admin->role->value,
            'permissions' => $permissions,
        ])->header('Cache-Control', 'no-store, max-age=0');
    }
}
