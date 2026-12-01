import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { AppointmentStatus } from "@prisma/client";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { validateManualAppointmentInput } from "@/lib/manual-appointment-input";
import { parseAppointmentDateFilter } from "@/lib/appointment-date-filter";
import { deleteAppointmentWithAudit } from "@/lib/appointment-delete";

const allowedStatuses = Object.values(AppointmentStatus);

/** Admin: manually add an appointment request without affecting restore POST. */
export async function PUT(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!(await hasAdminPermission(session, "appointments.create"))) {
    return errorResponse("Randevu talebi ekleme yetkiniz yok.", 403);
  }
  if (!hasAllowedOrigin(request)) return errorResponse("Geçersiz istek kaynağı.", 403);
  if (!isJsonRequest(request)) return errorResponse("İstek biçimi desteklenmiyor.", 415);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Geçersiz JSON içeriği.", 400);
  }

  const validated = validateManualAppointmentInput(body);
  if ("error" in validated) return errorResponse(validated.error, 400);

  try {
    const appointment = await prisma.$transaction(async (tx) => {
      const created = await tx.appointment.create({
        data: validated.data,
        select: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
          preferredDate: true,
          preferredTime: true,
          message: true,
          status: true,
          adminNote: true,
          archivedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      await tx.appointmentActionLog.create({
        data: {
          appointmentId: created.id,
          adminUserId: session.adminId,
          action: "ADMIN_CREATE",
          details: "Yönetici tarafından randevu talebi eklendi.",
        },
      });
      return created;
    });
    return NextResponse.json({ success: true, appointment }, { status: 201 });
  } catch (error) {
    console.error("Admin appointment creation failed:", error);
    return errorResponse("Randevu talebi kaydedilemedi.", 500);
  }
}

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

function hasAllowedOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  // Origin başlığı yoksa mevcut davranış korunur.
  if (!origin) return true;

  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

function isJsonRequest(request: NextRequest) {
  return request.headers.get("content-type")?.includes("application/json") ?? false;
}

/** Aktif veya arşivlenmiş randevuları sayfalı olarak listeler. */
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!(await hasAdminPermission(session, "appointments.view"))) {
    return errorResponse("Bu işlem için yetkiniz yok.", 403);
  }

  const params = request.nextUrl.searchParams;
  const requestedStatus = params.get("status");
  const search = params.get("q")?.trim().slice(0, 100);
  const dateFilter = parseAppointmentDateFilter(params.get("date"));
  const archivedOnly = params.get("archived") === "true";
  const pageValue = Number(params.get("page") ?? "1");
  const page = Number.isInteger(pageValue) && pageValue > 0
    ? Math.min(pageValue, 100000)
    : 1;
  const pageSize = 20;

  if (
    requestedStatus &&
    requestedStatus !== "ALL" &&
    !allowedStatuses.includes(requestedStatus as AppointmentStatus)
  ) {
    return errorResponse("Geçersiz randevu durumu.", 400);
  }
  if (dateFilter && "error" in dateFilter) {
    return errorResponse("Geçersiz randevu tarihi.", 400);
  }

  const where = {
    archivedAt: archivedOnly ? { not: null } : null,
    ...(dateFilter && "preferredDate" in dateFilter ? { preferredDate: dateFilter.preferredDate } : {}),
    ...(!archivedOnly && requestedStatus && requestedStatus !== "ALL"
      ? { status: requestedStatus as AppointmentStatus }
      : {}),
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: "insensitive" as const } },
            { phone: { contains: search } },
            { email: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  try {
    const [appointments, total, statusCounts] = await Promise.all([
      prisma.appointment.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
          preferredDate: true,
          preferredTime: true,
          message: true,
          status: true,
          adminNote: true,
          archivedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.appointment.count({ where }),
      prisma.appointment.groupBy({
        by: ["status"],
        where: { archivedAt: null },
        _count: { _all: true },
      }),
    ]);

    return NextResponse.json({
      success: true,
      appointments,
      archived: archivedOnly,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      counts: {
        ALL: statusCounts.reduce((sum, item) => sum + item._count._all, 0),
        PENDING: statusCounts.find((item) => item.status === "PENDING")?._count._all ?? 0,
        CONFIRMED: statusCounts.find((item) => item.status === "CONFIRMED")?._count._all ?? 0,
        REJECTED: statusCounts.find((item) => item.status === "REJECTED")?._count._all ?? 0,
        CANCELLED: statusCounts.find((item) => item.status === "CANCELLED")?._count._all ?? 0,
        COMPLETED: statusCounts.find((item) => item.status === "COMPLETED")?._count._all ?? 0,
      },
    });
  } catch (error) {
    console.error("Admin appointment list failed:", error);
    return errorResponse("Randevular şu anda yüklenemiyor.", 500);
  }
}

/** Randevu durumunu veya yönetici notunu günceller. */
export async function PATCH(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!hasAllowedOrigin(request)) return errorResponse("Geçersiz istek kaynağı.", 403);
  if (!isJsonRequest(request)) return errorResponse("İstek biçimi desteklenmiyor.", 415);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Geçersiz JSON içeriği.", 400);
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Geçersiz istek.", 400);
  }

  const data = body as Record<string, unknown>;
  const id = typeof data.id === "string" ? data.id.trim() : "";
  const status = typeof data.status === "string" ? data.status : undefined;
  const adminNote = typeof data.adminNote === "string" ? data.adminNote.trim() : undefined;

  if (!id || id.length > 100) return errorResponse("Geçerli bir randevu seçin.", 400);
  if (status !== undefined && !allowedStatuses.includes(status as AppointmentStatus)) {
    return errorResponse("Geçersiz randevu durumu.", 400);
  }
  if (adminNote !== undefined && adminNote.length > 1000) {
    return errorResponse("Yönetici notu en fazla 1000 karakter olabilir.", 400);
  }
  if (status === undefined && adminNote === undefined) {
    return errorResponse("Güncellenecek bir alan belirtin.", 400);
  }
  if (data.adminNote !== undefined && typeof data.adminNote !== "string") {
    return errorResponse("Yönetici notu geçersiz.", 400);
  }

  try {
    const existing = await prisma.appointment.findFirst({
      where: { id, archivedAt: null },
      select: { id: true, status: true, adminNote: true },
    });

    if (!existing) return errorResponse("Randevu bulunamadı veya arşivlenmiş.", 404);

    const changes: string[] = [];
    if (status !== undefined && status !== existing.status) {
      changes.push(`Durum: ${existing.status} → ${status}`);
    }
    if (adminNote !== undefined && adminNote !== existing.adminNote) {
      changes.push("Yönetici notu güncellendi");
    }
    if (changes.length === 0) {
      return NextResponse.json({ success: true, unchanged: true });
    }

    if (
      status !== undefined &&
      status !== existing.status &&
      !(await hasAdminPermission(session, "appointments.updateStatus"))
    ) {
      return errorResponse("Randevu durumunu değiştirme yetkiniz yok.", 403);
    }
    if (
      adminNote !== undefined &&
      adminNote !== existing.adminNote &&
      !(await hasAdminPermission(session, "appointments.manageNotes"))
    ) {
      return errorResponse("Yönetici notlarını değiştirme yetkiniz yok.", 403);
    }

    const appointment = await prisma.$transaction(async (tx) => {
      const updated = await tx.appointment.update({
        where: { id: existing.id },
        data: {
          ...(status !== undefined ? { status: status as AppointmentStatus } : {}),
          ...(adminNote !== undefined ? { adminNote: adminNote || null } : {}),
        },
        select: {
          id: true,
          fullName: true,
          phone: true,
          preferredDate: true,
          preferredTime: true,
          status: true,
          adminNote: true,
          updatedAt: true,
        },
      });

      await tx.appointmentActionLog.create({
        data: {
          appointmentId: existing.id,
          adminUserId: session.adminId,
          action: "ADMIN_UPDATE",
          details: changes.join("; ").slice(0, 1000),
        },
      });
      return updated;
    });

    return NextResponse.json({ success: true, appointment });
  } catch (error) {
    console.error("Admin appointment update failed:", error);
    return errorResponse("Randevu güncellenemedi.", 500);
  }
}

/** Seçilen randevuyu kalıcı olarak siler ve işlem günlüğünü korur. */
export async function DELETE(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!(await hasAdminPermission(session, "appointments.delete"))) {
    return errorResponse("Randevuyu kalıcı silmek için yetkiniz yok.", 403);
  }
  if (!hasAllowedOrigin(request)) return errorResponse("Geçersiz istek kaynağı.", 403);

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id || id.length > 100) return errorResponse("Geçerli bir randevu seçin.", 400);

  try {
    const deleted = await prisma.$transaction(async (tx) => {
      return deleteAppointmentWithAudit(tx, id, session.adminId);
    });
    if (!deleted) return errorResponse("Randevu bulunamadı.", 404);

    return NextResponse.json({
      success: true,
      message: "Randevu kalıcı olarak silindi. İşlem günlüğü korundu.",
      id: deleted.id,
    });
  } catch (error) {
    console.error("Admin appointment hard delete failed:", error);
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
      return errorResponse("Randevu bulunamadı veya başka bir işlem sırasında silindi.", 404);
    }
    return errorResponse("Randevu kalıcı olarak silinemedi.", 500);
  }
}

/** Arşivlenmiş randevuyu geri yükler ve işlem geçmişine yazar. */
export async function POST(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!(await hasAdminPermission(session, "appointments.restore"))) {
    return errorResponse("Randevu geri yüklemek için yönetici yetkisi gerekiyor.", 403);
  }
  if (!hasAllowedOrigin(request)) return errorResponse("Geçersiz istek kaynağı.", 403);
  if (!isJsonRequest(request)) return errorResponse("İstek biçimi desteklenmiyor.", 415);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Geçersiz JSON içeriği.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Geçersiz istek.", 400);
  }

  const data = body as Record<string, unknown>;
  const id = typeof data.id === "string" ? data.id.trim() : "";
  if (!id || id.length > 100) return errorResponse("Geçerli bir randevu seçin.", 400);

  try {
    const restored = await prisma.$transaction(async (tx) => {
      const existing = await tx.appointment.findFirst({
        where: { id, archivedAt: { not: null } },
        select: { id: true, fullName: true },
      });
      if (!existing) return null;

      const updateResult = await tx.appointment.updateMany({
        where: { id: existing.id, archivedAt: { not: null } },
        data: { archivedAt: null },
      });
      if (updateResult.count !== 1) return null;

      await tx.appointmentActionLog.create({
        data: {
          appointmentId: existing.id,
          adminUserId: session.adminId,
          action: "ADMIN_RESTORE",
          details: `Randevu arşivden geri yüklendi: ${existing.fullName}`.slice(0, 1000),
        },
      });
      return existing;
    });

    if (!restored) {
      return errorResponse("Arşivlenmiş randevu bulunamadı veya zaten geri yüklenmiş.", 404);
    }

    return NextResponse.json({
      success: true,
      message: "Randevu arşivden başarıyla geri yüklendi.",
      id: restored.id,
    });
  } catch (error) {
    console.error("Admin appointment restore failed:", error);
    return errorResponse("Randevu geri yüklenemedi.", 500);
  }
}

