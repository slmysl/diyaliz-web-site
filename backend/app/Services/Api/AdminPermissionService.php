<?php

namespace App\Services\Api;

use App\Enums\AdminRole;
use App\Models\AdminRolePermission;
use App\Models\AdminUser;

final class AdminPermissionService
{
    public const PERMISSIONS = [
        'appointments.view', 'appointments.create', 'appointments.updateStatus', 'appointments.manageNotes',
        'appointments.archive', 'appointments.delete', 'appointments.restore', 'appointments.export',
        'doctors.view', 'doctors.create', 'doctors.edit', 'doctors.delete', 'doctors.upload',
        'blog.view', 'blog.create', 'blog.edit', 'blog.publish', 'blog.delete', 'blog.upload', 'blog.generate', 'blog.analyze',
        'gallery.view', 'gallery.create', 'gallery.edit', 'gallery.delete', 'gallery.upload',
        'faq.view', 'faq.create', 'faq.edit', 'faq.delete', 'site-settings.view', 'site-settings.edit', 'site-settings.upload',
        'pages.view', 'pages.edit', 'pages.upload',
        'centers.view', 'centers.create', 'centers.edit', 'centers.delete',
        'diagrams.view', 'diagrams.edit',
    ];

    public function allows(AdminUser $admin, string $permission): bool
    {
        if ($admin->role === AdminRole::SUPER_ADMIN) {
            return true;
        }
        if (! in_array($permission, self::PERMISSIONS, true)) {
            return false;
        }

        $rolePermissions = AdminRolePermission::query()->where('role', $admin->role->value)->value('permissions');
        if (! is_array($rolePermissions)) {
            return false;
        }

        return ($rolePermissions[$permission] ?? false) === true;
    }
}
