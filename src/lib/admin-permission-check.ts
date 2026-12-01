type PermissionSession = {
  role: "SUPER_ADMIN" | "ADMIN" | "EDITOR";
};

export function isAdminPermissionAllowed(
  session: PermissionSession | null,
  permission: string,
  permissions: Record<string, boolean> | null | undefined,
): boolean {
  if (!session) return false;
  if (session.role === "SUPER_ADMIN") return true;
  if (session.role !== "ADMIN" && session.role !== "EDITOR") return false;
  return permissions?.[permission] === true;
}
