import type { ReactNode } from "react";
import { readAdminBrand } from "@/lib/admin-brand";
import AdminBrandLogo from "@/components/admin/AdminBrandLogo";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  CircleHelp,
  FileText,
  Images,
  LayoutDashboard,
  LogOut,
  Settings,
  Stethoscope,
  UserRound,
  Users,
  Clock3,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import { getAdminDashboardData } from "@/lib/admin-server-data";
import { getAdminRoleLabel } from "@/lib/admin-role-label";
import LogoutButton from "./LogoutButton";
export const instant = false;

type AppointmentStatus =
  | "PENDING"
  | "CONFIRMED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED";

const statusLabels: Record<AppointmentStatus, string> = {
  PENDING: "Bekliyor",
  CONFIRMED: "Onaylandı",
  REJECTED: "Reddedildi",
  CANCELLED: "İptal edildi",
  COMPLETED: "Tamamlandı",
};

const statusStyles: Record<AppointmentStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  CONFIRMED: "bg-blue-50 text-blue-700 ring-blue-200",
  REJECTED: "bg-red-50 text-red-700 ring-red-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

const navigation = [
  { label: "Genel Bakış", href: "/admin", icon: LayoutDashboard },
  { label: "Randevular", href: "/admin/randevular", icon: CalendarDays },
  { label: "Doktorlar", href: "/admin/doktorlar", icon: Stethoscope },
  { label: "Blog", href: "/admin/blog", icon: FileText },
  { label: "Galeri", href: "/admin/galeri", icon: Images },
  { label: "Sıkça Sorulan Sorular", href: "/admin/sss", icon: CircleHelp },
  { label: "Site Ayarları", href: "/admin/site-ayarlari", icon: Settings },
  { label: "Yöneticiler", href: "/admin/yoneticiler", icon: Users },
];

function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-sm ${className}`}
    >
      {children}
    </section>
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent,
  href,
}: {
  title: string;
  value: number;
  description: string;
  icon: typeof CalendarCheck;
  accent: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value.toLocaleString("tr-TR")}
          </p>
        </div>
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}>
          <Icon size={21} />
        </span>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-xs text-slate-500">{description}</span>
        <ArrowUpRight
          size={16}
          className="text-slate-400 transition group-hover:text-blue-600"
        />
      </div>
    </Link>
  );
}

export default async function AdminDashboardPage() {
  const session = await getAdminSession();

  if (!session?.adminId) {
    redirect("/admin/giris");
  }

  const {
    admin,
    todayAppointments,
    pendingAppointments,
    monthlyAppointments,
    recentAppointments,
    recentActions,
    doctorCount,
    publishedDoctorCount,
    blogCount,
    publishedBlogCount,
    galleryCount,
    faqCount,
    siteSettings,
    months,
  } = await getAdminDashboardData(session.adminId);

  const now = new Date();
  const maxMonthlyCount = Math.max(1, ...months.map((item) => item.count));
  const totalContent = doctorCount + blogCount + galleryCount + faqCount;

  const roleLabel =
    session.role === "SUPER_ADMIN"
      ? "Süper Yönetici"
      : session.role === "ADMIN"
        ? "Yönetici"
        : "Editör";

  const roleBadgeLabel = getAdminRoleLabel(session.role);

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

        <div className="px-4 pt-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Yönetim
          </p>

          <nav className="space-y-1">
            {navigation.filter((item) => item.href !== "/admin/yoneticiler" || session.role !== "EDITOR").map(({ label, href, icon: Icon }) => {
              const active = href === "/admin";

              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-600 hover:bg-slate-50 hover:text-blue-700"
                  }`}
                >
                  <Icon size={19} />
                  <span>{label}</span>
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-4">
          <div className="rounded-2xl bg-gradient-to-br from-blue-700 to-blue-500 p-4 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <CheckCircle2 size={19} />
            </div>
            <p className="mt-3 text-sm font-semibold">Yönetim özeti</p>
            <p className="mt-1 text-xs leading-5 text-blue-100">
              Randevu ve kurumsal içeriklerinizi tek noktadan takip edin.
            </p>
            <Link
              href="/admin/site-ayarlari"
              className="mt-4 flex items-center justify-between rounded-lg bg-white px-3 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
            >
              Site ayarları
              <ArrowRight size={15} />
            </Link>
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
                  Yönetim <span className="mx-1">/</span> Genel Bakış
                </p>
                <h1 className="mt-1 text-xl font-bold tracking-tight">
                  Yönetim paneli
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 sm:flex-nowrap sm:gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold">
                  {admin?.name ?? "Yönetici"}
                </p>
                <p className="text-xs text-slate-500">
                  {roleLabel}
                </p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-700 ring-1 ring-blue-100">
                <UserRound size={20} />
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
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-blue-700">
                {formatDate(now)}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Hoş geldiniz{admin?.name ? `, ${admin.name}` : ""}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Merkezinizin randevu ve içerik durumunu buradan takip edebilirsiniz.
              </p>
            </div>
            <Link
              href="/admin/randevular"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
            >
              <CalendarCheck size={17} />
              Randevuları görüntüle
            </Link>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Bugünkü randevular"
              value={todayAppointments}
              description="Bugün için planlanan"
              icon={CalendarCheck}
              accent="bg-blue-50 text-blue-700"
              href="/admin/randevular"
            />
            <StatCard
              title="Bekleyen talepler"
              value={pendingAppointments}
              description="İşlem bekleyen randevular"
              icon={Clock3}
              accent="bg-amber-50 text-amber-700"
              href="/admin/randevular"
            />
            <StatCard
              title="Bu ay oluşturulan"
              value={monthlyAppointments}
              description="Oluşturulma tarihine göre"
              icon={CalendarDays}
              accent="bg-violet-50 text-violet-700"
              href="/admin/randevular"
            />
            <StatCard
              title="Kurumsal içerikler"
              value={totalContent}
              description="Doktor, blog, galeri ve SSS kayıtları"
              icon={FileText}
              accent="bg-emerald-50 text-emerald-700"
              href="/admin/site-ayarlari"
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">Randevu eğilimi</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Son altı ayda oluşturulan randevular
                  </p>
                </div>
                <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                  6 aylık görünüm
                </span>
              </div>

              <div className="mt-8 grid h-56 grid-cols-6 gap-3 sm:gap-5">
                {months.map((month) => {
                  const height = Math.max(
                    month.count > 0 ? 8 : 2,
                    (month.count / maxMonthlyCount) * 100,
                  );

                  return (
                    <div
                      key={month.key}
                      className="flex min-w-0 flex-col items-center justify-end"
                    >
                      <span className="mb-2 text-xs font-semibold text-slate-600">
                        {month.count}
                      </span>
                      <div className="flex h-40 w-full items-end justify-center rounded-t-lg bg-slate-50">
                        <div
                          className="w-3/5 max-w-10 rounded-t-lg bg-blue-500 transition-all"
                          style={{ height: `${height}%` }}
                          title={`${month.label}: ${month.count} randevu`}
                        />
                      </div>
                      <span className="mt-3 text-xs font-medium text-slate-500">
                        {month.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
                Grafik, randevuların tercih edilen tarihini değil, veritabanına
                kaydedildikleri tarihi esas alır.
              </p>
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">İçerik yönetimi</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Veritabanındaki kayıtların özeti
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <FileText size={20} />
                </span>
              </div>

              <div className="mt-5 space-y-1">
                {[
                  {
                    label: "Doktorlar",
                    total: doctorCount,
                    detail: `${publishedDoctorCount} yayında`,
                    href: "/admin/doktorlar",
                    icon: Stethoscope,
                  },
                  {
                    label: "Blog yazıları",
                    total: blogCount,
                    detail: `${publishedBlogCount} yayında`,
                    href: "/admin/blog",
                    icon: FileText,
                  },
                  {
                    label: "Galeri görselleri",
                    total: galleryCount,
                    detail: "Toplam kayıt",
                    href: "/admin/galeri",
                    icon: Images,
                  },
                  {
                    label: "Sıkça sorulan sorular",
                    total: faqCount,
                    detail: "Toplam kayıt",
                    href: "/admin/sss",
                    icon: CircleHelp,
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-slate-50"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                        <Icon size={18} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {item.label}
                        </span>
                        <span className="mt-1 block text-xs text-slate-500">
                          {item.detail}
                        </span>
                      </span>
                      <span className="text-lg font-bold tabular-nums">
                        {item.total}
                      </span>
                      <ArrowRight size={15} className="text-slate-400" />
                    </Link>
                  );
                })}
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Settings size={16} className="text-slate-500" />
                  İletişim bilgileri
                </div>
                <p className="mt-2 break-words text-sm text-slate-600">
                  {siteSettings?.phone || "Telefon henüz tanımlanmamış"}
                </p>
                <p className="mt-1 break-words text-sm text-slate-600">
                  {siteSettings?.email || "E-posta henüz tanımlanmamış"}
                </p>
                <Link
                  href="/admin/site-ayarlari"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
                >
                  Bilgileri düzenle <ArrowRight size={14} />
                </Link>
              </div>
            </Card>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
            <Card className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-6">
                <div>
                  <h2 className="text-base font-bold">Son randevular</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Sisteme en son kaydedilen başvurular
                  </p>
                </div>
                <Link
                  href="/admin/randevular"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-800"
                >
                  Tümünü gör <ArrowRight size={15} />
                </Link>
              </div>

              {recentAppointments.length === 0 ? (
                <div className="border-t border-slate-100 px-6 py-12 text-center">
                  <CalendarDays
                    size={30}
                    className="mx-auto text-slate-300"
                  />
                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    Henüz randevu bulunmuyor
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Yeni randevu talepleri burada görüntülenecek.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left">
                    <thead>
                      <tr className="border-y border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-6 py-3">Başvuru sahibi</th>
                        <th className="px-4 py-3">Tercih edilen tarih</th>
                        <th className="px-4 py-3">Durum</th>
                        <th className="px-6 py-3">Kayıt tarihi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentAppointments.map((appointment) => {
                        const status =
                          appointment.status as AppointmentStatus;

                        return (
                          <tr
                            key={appointment.id}
                            className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70"
                          >
                            <td className="px-6 py-4">
                              <p className="text-sm font-semibold text-slate-800">
                                {appointment.fullName}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {appointment.phone}
                              </p>
                            </td>
                            <td className="px-4 py-4">
                              <p className="text-sm font-medium">
                                {formatDate(appointment.preferredDate)}
                              </p>
                              <p className="mt-1 text-xs text-slate-500">
                                {appointment.preferredTime}
                              </p>
                            </td>
                            <td className="px-4 py-4">
                              <span
                                className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                                  statusStyles[status] ??
                                  "bg-slate-100 text-slate-600 ring-slate-200"
                                }`}
                              >
                                {statusLabels[status] ?? status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-xs text-slate-500">
                              {formatDateTime(appointment.createdAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold">Son yönetim işlemleri</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Kaydedilen randevu işlem geçmişi
                  </p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <Activity size={19} />
                </span>
              </div>

              {recentActions.length === 0 ? (
                <div className="py-10 text-center">
                  <Clock3 size={28} className="mx-auto text-slate-300" />
                  <p className="mt-3 text-sm font-medium text-slate-600">
                    Henüz işlem kaydı bulunmuyor
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Randevular üzerinde yapılan kayıtlı işlemler burada görünür.
                  </p>
                </div>
              ) : (
                <ol className="mt-6 space-y-5">
                  {recentActions.map((action) => (
                    <li key={action.id} className="flex gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                        <Activity size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-semibold text-slate-800">
                          {action.action}
                        </p>
                        {action.details && (
                          <p className="mt-1 break-words text-xs leading-5 text-slate-500">
                            {action.details}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-slate-400">
                          {action.adminUser?.name ?? "Yönetici"} ·{" "}
                          {formatDateTime(action.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}

              <div className="mt-5 rounded-xl bg-blue-50/70 p-4">
                <p className="text-xs leading-5 text-blue-800">
                  Bu bölüm yalnızca randevu işlem günlüğündeki kayıtları gösterir;
                  diğer yönetim faaliyetlerinin tamamını kapsamaz.
                </p>
              </div>
            </Card>
          </section>

          <footer className="flex flex-col gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {siteSettings?.siteName ?? readAdminBrand().siteName} · Yönetim Paneli
            </span>
            <span>Yetki: {roleLabel}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
