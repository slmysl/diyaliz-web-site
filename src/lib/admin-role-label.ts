export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "EDITOR";

const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: "Süper Yönetici",
  ADMIN: "Yönetici",
  EDITOR: "Editör",
};

export function isAdminRole(value: unknown): value is AdminRole {
  return value === "SUPER_ADMIN" || value === "ADMIN" || value === "EDITOR";
}

export function getAdminRoleLabel(role: unknown): string | null {
  return isAdminRole(role) ? ROLE_LABELS[role] : null;
}
