"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CircleHelp,
  Building2,
  FileStack,
  FileText,
  Images,
  LayoutDashboard,
  Network,
  Settings,
  Stethoscope,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import LogoutButton from "./LogoutButton";
import AdminBrandLogo from "@/components/admin/AdminBrandLogo";
import { readAdminBrand } from "@/lib/admin-brand";
import { getAdminRoleLabel, isAdminRole, type AdminRole } from "@/lib/admin-role-label";
const navigation = [
  { label: "Genel Bakış", href: "/admin", icon: LayoutDashboard },
  { label: "Randevular", href: "/admin/randevular", icon: CalendarDays },
  { label: "Doktorlar", href: "/admin/doktorlar", icon: Stethoscope },
  { label: "Blog", href: "/admin/blog", icon: FileText },
  { label: "Galeri", href: "/admin/galeri", icon: Images },
  { label: "Sıkça Sorulan Sorular", href: "/admin/sss", icon: CircleHelp },
  { label: "Şemalar", href: "/admin/semalar", icon: Network },
  { label: "Sayfalar", href: "/admin/sayfalar", icon: FileStack },
  { label: "Merkezler", href: "/admin/merkezler", icon: Building2 },
  { label: "Site Ayarları", href: "/admin/site-ayarlari", icon: Settings },
  { label: "Yöneticiler", href: "/admin/yoneticiler", icon: Users },
  { label: "Profilim", href: "/admin/profilim", icon: Users },
];
function readBootUser(): { name: string | null; role: AdminRole | null } {
  if (typeof document === "undefined") return { name: null, role: null };
  try {
    const raw = document.getElementById("admin-root")?.getAttribute("data-user");
    const user = raw ? JSON.parse(raw) : null;
    const name = typeof user?.name === "string" && user.name.trim() ? user.name.trim() : null;
    return { name, role: isAdminRole(user?.role) ? user.role : null };
  } catch {
    return { name: null, role: null };
  }
}

export default function AdminShell({
  children,
  title,
  description,
  adminName = "Yönetici",
  roleLabel = "Yönetim",
}: {
  children: ReactNode;
  title: string;
  description?: string;
  adminName?: string;
  roleLabel?: string;
}) {
  const pathname = usePathname();
  // Laravel paneli oturum bilgisini #admin-root üzerinde verir; varsa ilk çizimde onu kullan.
  const [bootUser] = useState(readBootUser);
  const [brand] = useState(readAdminBrand);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(bootUser.role);
  const [profileName, setProfileName] = useState<string | null>(bootUser.name);

  useEffect(() => {
    let cancelled = false;

    async function loadRole() {
      try {
        const response = await fetch("/api/admin/profile", { cache: "no-store" });
        const result = await response.json();
        const role = result?.success ? result.profile?.role : null;
        const name = result?.success ? result.profile?.name : null;
        if (cancelled) return;
        setAdminRole(isAdminRole(role) ? role : null);
        if (typeof name === "string" && name.trim()) setProfileName(name.trim());
      } catch {
        if (!cancelled) setAdminRole(null);
      }
    }

    void loadRole();
    return () => {
      cancelled = true;
    };
  }, []);

  const roleBadgeLabel = getAdminRoleLabel(adminRole);
  const displayName = profileName ?? adminName;
  const displayRole = roleBadgeLabel ?? getAdminRoleLabel(roleLabel) ?? roleLabel;

  const visibleNavigation = navigation.filter(
    (item) => item.href !== "/admin/yoneticiler" || adminRole === "ADMIN" || adminRole === "SUPER_ADMIN",
  );
  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <Link
          href="/admin"
          aria-label="Admin ana sayfası"
          className="flex items-center border-b border-slate-100 px-6 py-6"
        >
          <AdminBrandLogo className="w-[190px]" />
        </Link>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Yönetim Menüsü
          </p>
          {visibleNavigation.map(({ label, href, icon: Icon }) => {
            const active =
              href === "/admin"
                ? pathname === "/admin"
                : pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="truncate text-sm font-semibold">{displayName}</p>
            <p className="mt-1 text-xs text-slate-500">{displayRole}</p>
          </div>
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
          <div className="flex min-h-[76px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <AdminBrandLogo
                href="/admin"
                className="w-[105px] sm:w-[130px] lg:hidden"
              />
              <div className="min-w-0">
                <p className="text-xs text-slate-500">
                  {brand.siteName} / Yönetim Paneli
                </p>
                <h1 className="mt-1 text-xl font-bold tracking-tight">{title}</h1>
                {description && (
                  <p className="mt-1 text-sm text-slate-500">{description}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 sm:flex-nowrap sm:gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold">{displayName}</p>
              </div>
              {roleBadgeLabel && (
                <span
                  aria-label={`Oturum rolü: ${roleBadgeLabel}`}
                  className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 shadow-sm sm:px-3"
                >
                  {roleBadgeLabel}
                </span>
              )}
              <LogoutButton />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1600px] space-y-7 p-5 sm:p-8">
          {children}
          <footer className="border-t border-slate-200 pt-5 text-xs text-slate-500">
            {brand.siteName} · Yönetim Paneli
          </footer>
        </main>
      </div>
    </div>
  );
}
