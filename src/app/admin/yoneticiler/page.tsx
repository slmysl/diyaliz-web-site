import { redirect } from "next/navigation";
import AdminShell from "../AdminShell";
import { getAdminSession } from "@/lib/admin-session";
import YoneticilerPageClient from "./AdminUsersClient";

export const instant = false;

export default async function YoneticilerPage() {
  const session = await getAdminSession();

  if (!session) redirect("/admin/giris");

  if (session.role === "EDITOR") {
    return (
      <AdminShell title="Yönetici Yönetimi">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          Bu sayfaya erişmek için Yönetici veya Süper Yönetici yetkisi gerekiyor.
        </div>
      </AdminShell>
    );
  }

  return <YoneticilerPageClient adminRole={session.role} />;
}
