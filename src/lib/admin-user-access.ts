export type AdminUserRole = "SUPER_ADMIN" | "ADMIN" | "EDITOR";

export function canViewAdminUsers(
  role: AdminUserRole | null | undefined,
): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export function canManageAdminUsers(
  role: AdminUserRole | null | undefined,
): boolean {
  return role === "SUPER_ADMIN";
}

export function wouldRemoveLastActiveSuperAdmin(
  currentRole: AdminUserRole,
  currentIsActive: boolean,
  nextRole: AdminUserRole,
  nextIsActive: boolean,
  activeSuperAdminCount: number,
): boolean {
  return currentRole === "SUPER_ADMIN" && currentIsActive &&
    (nextRole !== "SUPER_ADMIN" || !nextIsActive) && activeSuperAdminCount <= 1;
}
