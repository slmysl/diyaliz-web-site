
import type { ReactNode } from "react";
import { getAdminSession } from "@/lib/admin-session";
import { requireAdminPageSession } from "@/lib/admin-page-access";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  requireAdminPageSession(await getAdminSession());
  return <>{children}</>;
}
