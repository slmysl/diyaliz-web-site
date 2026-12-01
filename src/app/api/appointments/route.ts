import { NextRequest, NextResponse } from "next/server";
import { AppointmentStatus } from "@prisma/client";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { hasAdminPermission, type AdminPermission } from "@/lib/admin-permissions";
import { hasSameOrigin } from "@/lib/request-origin";

const allowedStatuses = Object.values(AppointmentStatus);
const pageSize = 20;

type AppointmentBody = {
  id?: unknown;
  status?: unknown;
  adminNote?: unknown;
};

function jsonError(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function requireAdmin(
  permission: AdminPermission | null,
  allowedRoles: string[] = [],
) {
  const session = await getAdminSession();

  if (!session) {
    return {
      ok: false as const,
      response: jsonError("Oturum açmanız gerekiyor.", 401),
    };
  }

  if (
    (permission && !(await hasAdminPermission(session, permission))) ||
    (allowedRoles.length > 0 && !allowedRoles.includes(session.role))
  ) {
    return {
      ok: false as const,
      response: jsonError("Bu işlem için yetkiniz yok.", 403),
    };
  }

  return { ok: true as const, session };
}

function hasValidOrigin(request: NextRequest, requireOrigin = false) {
  const origin = request.headers.get("origin");

  if (!origin) return !requireOrigin;

  return hasSameOrigin(origin, request.url, request.headers.get("host"));
}

async function readJsonBody(
  request: NextRequest,
): Promise<Record<string, unknown> | null> {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return null;
  }

  const body: unknown = await request.json().catch(() => null);
  return isObject(body) ? body : null;
}

/** Yönetici: randevuları listele, ara, filtrele ve sayfala. */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin("appointments.view");
  if (!auth.ok) return auth.response;

  const params = request.nextUrl.searchParams;
  const rawPage = Number(params.get("page") ?? "1");
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const requestedStatus = params.get("status") ?? "ALL";
  const search = (params.get("q") ?? "").trim().slice(0, 100);

  if (
    requestedStatus !== "ALL" &&
    !allowedStatuses.includes(requestedStatus as AppointmentStatus)
  ) {
    return jsonError("Geçersiz randevu durumu.", 400);
  }

  const where = {
    ...(requestedStatus !== "ALL"
      ? { status: requestedStatus as AppointmentStatus }
      : {}),
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: "insensitive" as const } },
            { phone: { contains: search } },
          ],
        }
      : {}),
  };

  try {
    const [appointments, total, statusGroups] = await Promise.all([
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
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.appointment.count({ where }),
      prisma.appointment.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
    ]);

    const counts: Record<string, number> = {
      ALL: statusGroups.reduce((sum, item) => sum + item._count._all, 0),
      PENDING: 0,
      CONFIRMED: 0,
      REJECTED: 0,
      CANCELLED: 0,
      COMPLETED: 0,
    };

    for (const item of statusGroups) {
      counts[item.status] = item._count._all;
    }

    return NextResponse.json({
      success: true,
      appointments,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      counts,
    });
  } catch (error) {
    console.error("Admin appointments list failed:", error);
    return jsonError("Randevular yüklenemedi.", 500);
  }
}

/** Yönetici: randevu durumunu ve notunu güncelle. */
export async function PATCH(request: NextRequest) {
  const auth = await requireAdmin(null);
  if (!auth.ok) return auth.response;

  if (!hasValidOrigin(request)) {
    return jsonError("Geçersiz istek kaynağı.", 403);
  }

  const body = await readJsonBody(request);
  if (!body) {
    return jsonError("Geçerli JSON biçiminde veri gönderin.", 400);
  }

  const data = body as AppointmentBody;
  const id = typeof data.id === "string" ? data.id.trim() : "";

  if (!id) return jsonError("Randevu kimliği eksik.", 400);

  if (
    typeof data.status !== "string" ||
    !allowedStatuses.includes(data.status as AppointmentStatus)
  ) {
    return jsonError("Geçersiz randevu durumu.", 400);
  }

  if (
    data.adminNote !== undefined &&
    (typeof data.adminNote !== "string" || data.adminNote.length > 1000)
  ) {
    return jsonError("Yönetici notu en fazla 1000 karakter olabilir.", 400);
  }

  try {
    const existing = await prisma.appointment.findUnique({
      where: { id },
      select: { status: true, adminNote: true },
    });
    if (!existing) return jsonError("Randevu bulunamadı veya daha önce silinmiş.", 404);

    if (
      data.status !== existing.status &&
      !(await hasAdminPermission(auth.session, "appointments.updateStatus"))
    ) {
      return jsonError("Randevu durumunu değiştirme yetkiniz yok.", 403);
    }

    if (
      typeof data.adminNote === "string" &&
      data.adminNote.trim() !== (existing.adminNote ?? "") &&
      !(await hasAdminPermission(auth.session, "appointments.manageNotes"))
    ) {
      return jsonError("Yönetici notlarını değiştirme yetkiniz yok.", 403);
    }

    const appointment = await prisma.appointment.update({
      where: { id },
      data: {
        status: data.status as AppointmentStatus,
        ...(typeof data.adminNote === "string"
          ? { adminNote: data.adminNote.trim() || null }
          : {}),
      },
      select: { id: true, status: true, adminNote: true, updatedAt: true },
    });

    return NextResponse.json({ success: true, appointment });
  } catch (error) {
    if (isObject(error) && error.code === "P2025") {
      return jsonError("Randevu bulunamadı veya daha önce silinmiş.", 404);
    }

    console.error("Admin appointment update failed:", error);
    return jsonError("Randevu güncellenemedi.", 500);
  }
}

/** Yalnızca SUPER_ADMIN ve ADMIN randevu silebilir. */
export async function DELETE(request: NextRequest) {
  // This legacy endpoint permanently deletes; it is not the admin panel's
  // archive operation, so retain its original SUPER_ADMIN/ADMIN role gate.
  const auth = await requireAdmin(null, ["SUPER_ADMIN", "ADMIN"]);
  if (!auth.ok) return auth.response;

  if (!hasValidOrigin(request)) {
    return jsonError("Geçersiz istek kaynağı.", 403);
  }

  const id = request.nextUrl.searchParams.get("id")?.trim();
  if (!id) return jsonError("Silinecek randevunun kimliği eksik.", 400);

  try {
    await prisma.appointment.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Randevu başarıyla silindi.", id });
  } catch (error) {
    if (isObject(error) && error.code === "P2025") {
      return jsonError("Randevu bulunamadı veya daha önce silinmiş.", 404);
    }

    console.error("Admin appointment delete failed:", error);
    return jsonError("Randevu silinemedi.", 500);
  }
}

/** Public appointment writes are handled by Laravel through src/proxy.ts only. */
export async function POST() {
  return jsonError("Laravel randevu API'si yap\u0131land\u0131r\u0131lmal\u0131d\u0131r.", 503);
}
