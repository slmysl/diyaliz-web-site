
import { prisma } from "@/lib/prisma";
import type { AdminSession } from "@/lib/admin-session";
import { isAdminPermissionAllowed } from "@/lib/admin-permission-check";
import { fetchLaravelAdminJson, LaravelApiError } from "@/lib/laravel-admin-api";
export { isAdminPermissionAllowed } from "@/lib/admin-permission-check";

export const ADMIN_PERMISSIONS = {
  appointments: [
    "appointments.view",
    "appointments.create",
    "appointments.updateStatus",
    "appointments.manageNotes",
    "appointments.archive",
    "appointments.delete",
    "appointments.restore",
    "appointments.export",
  ],
  doctors: [
    "doctors.view",
    "doctors.create",
    "doctors.edit",
    "doctors.delete",
    "doctors.upload",
  ],
  blog: [
    "blog.view",
    "blog.create",
    "blog.edit",
    "blog.publish",
    "blog.delete",
    "blog.upload",
    "blog.generate",
    "blog.analyze",
  ],
  gallery: [
    "gallery.view",
    "gallery.create",
    "gallery.edit",
    "gallery.delete",
    "gallery.upload",
  ],
  faq: [
    "faq.view",
    "faq.create",
    "faq.edit",
    "faq.delete",
  ],
  siteSettings: [
    "site-settings.view",
    "site-settings.edit",
    "site-settings.upload",
  ],
  pages: [
    "pages.view",
    "pages.edit",
    "pages.upload",
  ],
  centers: [
    "centers.view",
    "centers.create",
    "centers.edit",
    "centers.delete",
  ],
  diagrams: [
    "diagrams.view",
    "diagrams.edit",
  ],
} as const;

export type AdminPermission =
  (typeof ADMIN_PERMISSIONS)[keyof typeof ADMIN_PERMISSIONS][number];

export type AdminPermissionMap = Record<AdminPermission, boolean>;

export function createDefaultPermissions(): AdminPermissionMap {
  const permissions = {} as AdminPermissionMap;

  for (const group of Object.values(ADMIN_PERMISSIONS)) {
    for (const permission of group) {
      permissions[permission] = false;
    }
  }

  return permissions;
}

export function normalizePermissions(value: unknown): AdminPermissionMap {
  const defaults = createDefaultPermissions();

  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return defaults;
  }

  const stored = value as Record<string, unknown>;

  for (const group of Object.values(ADMIN_PERMISSIONS)) {
    for (const permission of group) {
      defaults[permission] = stored[permission] === true;
    }
  }

  return defaults;
}

export async function getRolePermissions(
  role: "ADMIN" | "EDITOR"
): Promise<AdminPermissionMap> {
  if (process.env.LARAVEL_API_BASE_URL?.trim()) {
    try {
      const response = await fetchLaravelAdminJson<{
        success: boolean;
        role: "SUPER_ADMIN" | "ADMIN" | "EDITOR";
        permissions: unknown;
      }>("/api/admin/my-permissions");

      if (!response?.success || response.role !== role) {
        return createDefaultPermissions();
      }

      return normalizePermissions(response.permissions);
    } catch (error) {
      if (error instanceof LaravelApiError && [401, 403].includes(error.status)) {
        return createDefaultPermissions();
      }
      throw error;
    }
  }

  const record = await prisma.adminRolePermission.findUnique({
    where: { role },
    select: { permissions: true },
  });

  return normalizePermissions(record?.permissions);
}

export async function hasAdminPermission(
  session: AdminSession | null,
  permission: AdminPermission
): Promise<boolean> {
  if (!session || session.role === "SUPER_ADMIN") {
    return isAdminPermissionAllowed(session, permission, undefined);
  }

  if (session.role !== "ADMIN" && session.role !== "EDITOR") return false;

  const permissions = await getRolePermissions(session.role);
  return isAdminPermissionAllowed(session, permission, permissions);
}
