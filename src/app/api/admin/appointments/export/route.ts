import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getAdminSession } from "@/lib/admin-session";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/prisma";
import { AppointmentStatus } from "@prisma/client";
const allowedStatuses = Object.values(AppointmentStatus);
const statusLabels: Record<string, string> = {
  PENDING: "Bekliyor",
  CONFIRMED: "Onaylandi",
  REJECTED: "Reddedildi",
  CANCELLED: "Iptal edildi",
  COMPLETED: "Tamamlandi",
};
function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, error: message },
    { status },
  );
}
function formatDate(value: Date | null | undefined) {
  if (!value) return "";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(value);
}
export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return errorResponse("Oturum acmaniz gerekiyor.", 401);
  }
  if (!(await hasAdminPermission(session, "appointments.export"))) {
    return errorResponse("Bu islem icin yetkiniz yok.", 403);
  }
  const requestedStatus =
    request.nextUrl.searchParams.get("status") ?? "ALL";
  const search = request.nextUrl.searchParams.get("q")?.trim().slice(0, 100);
  if (
    requestedStatus !== "ALL" &&
    !allowedStatuses.includes(requestedStatus as AppointmentStatus)
  ) {
    return errorResponse("Gecersiz randevu durumu.", 400);
  }
  const where = {
    ...(requestedStatus !== "ALL"
      ? { status: requestedStatus as AppointmentStatus }
      : {}),
    ...(search
      ? {
          OR: [
            {
              fullName: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            { phone: { contains: search } },
          ],
        }
      : {}),
  };
  try {
    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        fullName: true,
        phone: true,
        email: true,
        preferredDate: true,
        preferredTime: true,
        message: true,
        status: true,
        adminNote: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    const rows = appointments.map((item) => ({
      "Hasta Adi Soyadi": item.fullName,
      Telefon: item.phone,
      "E-posta": item.email ?? "",
      "Tercih Edilen Tarih": formatDate(item.preferredDate),
      "Tercih Edilen Saat": item.preferredTime,
      "Randevu Durumu": statusLabels[item.status] ?? item.status,
      "Hasta Mesaji": item.message ?? "",
      "Yonetici Notu": item.adminNote ?? "",
      "Kayit Tarihi": formatDate(item.createdAt),
      "Son Guncelleme": formatDate(item.updatedAt),
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet["!cols"] = [
      { wch: 26 },
      { wch: 18 },
      { wch: 30 },
      { wch: 20 },
      { wch: 18 },
      { wch: 20 },
      { wch: 40 },
      { wch: 40 },
      { wch: 18 },
      { wch: 18 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Randevular");
    const file = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
    });
    return new NextResponse(file, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="afyon-can-randevular.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Appointment Excel export failed:", error);
    return errorResponse("Excel dosyasi olusturulamadi.", 500);
  }
}

