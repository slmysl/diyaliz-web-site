import { prisma } from "@/lib/prisma";
import { fetchLaravelAdminJson, LaravelApiError } from "@/lib/laravel-admin-api";
import type { AdminSession } from "@/lib/admin-session";

export type AdminProfileData = {
  id: string;
  name: string;
  email: string;
  role: AdminSession["role"];
  isActive: boolean;
};

type AdminDashboardData = {
  admin: { name: string; email: string; role: AdminSession["role"] } | null;
  todayAppointments: number;
  pendingAppointments: number;
  monthlyAppointments: number;
  recentAppointments: Array<{
    id: string;
    fullName: string;
    phone: string;
    preferredDate: Date;
    preferredTime: string;
    status: string;
    createdAt: Date;
  }>;
  recentActions: Array<{
    id: string;
    action: string;
    details: string | null;
    createdAt: Date;
    adminUser: { name: string } | null;
  }>;
  doctorCount: number;
  publishedDoctorCount: number;
  blogCount: number;
  publishedBlogCount: number;
  galleryCount: number;
  faqCount: number;
  siteSettings: { siteName: string; phone: string | null; email: string | null; address: string | null } | null;
  months: Array<{ key: string; label: string; count: number }>;
};

function asDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

export async function getAdminProfile(adminId: string): Promise<AdminProfileData | null> {
  try {
    const response = await fetchLaravelAdminJson<{
      success: boolean;
      profile?: AdminProfileData;
    }>("/api/admin/profile");
    if (response) return response.success ? response.profile ?? null : null;
  } catch (error) {
    if (error instanceof LaravelApiError && [401, 403].includes(error.status)) return null;
    throw error;
  }

  return prisma.adminUser.findUnique({
    where: { id: adminId },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
}

export async function getAdminDashboardData(adminId: string): Promise<AdminDashboardData> {
  const response = await fetchLaravelAdminJson<AdminDashboardData>("/api/admin/dashboard");
  if (response) {
    return {
      ...response,
      recentAppointments: response.recentAppointments.map((appointment) => ({
        ...appointment,
        preferredDate: asDate(appointment.preferredDate),
        createdAt: asDate(appointment.createdAt),
      })),
      recentActions: response.recentActions.map((action) => ({
        ...action,
        createdAt: asDate(action.createdAt),
      })),
    };
  }

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

  const [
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
    monthlyAppointmentRows,
  ] = await Promise.all([
    prisma.adminUser.findUnique({ where: { id: adminId }, select: { name: true, email: true, role: true } }),
    prisma.appointment.count({ where: { preferredDate: { gte: todayStart, lt: tomorrowStart } } }),
    prisma.appointment.count({ where: { status: "PENDING" } }),
    prisma.appointment.count({ where: { createdAt: { gte: monthStart, lt: nextMonthStart } } }),
    prisma.appointment.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: 7,
      select: { id: true, fullName: true, phone: true, preferredDate: true, preferredTime: true, status: true, createdAt: true },
    }),
    prisma.appointmentActionLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, action: true, details: true, createdAt: true, adminUser: { select: { name: true } } },
    }),
    prisma.doctor.count(),
    prisma.doctor.count({ where: { isPublished: true } }),
    prisma.blogPost.count(),
    prisma.blogPost.count({ where: { status: "PUBLISHED" } }),
    prisma.galleryImage.count(),
    prisma.fAQ.count(),
    prisma.siteSettings.findUnique({ where: { id: "main" }, select: { siteName: true, phone: true, email: true, address: true } }),
    prisma.appointment.findMany({
      where: { createdAt: { gte: sixMonthsAgo, lt: nextMonthStart } },
      select: { createdAt: true },
    }),
  ]);

  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: new Intl.DateTimeFormat("tr-TR", { month: "short" }).format(date),
      count: 0,
    };
  });

  for (const appointment of monthlyAppointmentRows) {
    const key = `${appointment.createdAt.getFullYear()}-${appointment.createdAt.getMonth()}`;
    const month = months.find((item) => item.key === key);
    if (month) month.count += 1;
  }

  return {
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
  };
}
