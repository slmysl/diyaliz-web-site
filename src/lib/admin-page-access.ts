import { redirect } from "next/navigation";

export type AdminPageSession = {
  adminId: string;
  role: "SUPER_ADMIN" | "ADMIN" | "EDITOR";
};

export function requireAdminPageSession<T extends AdminPageSession>(session: T | null): T {
  if (!session?.adminId) redirect("/admin/giris");
  return session;
}
