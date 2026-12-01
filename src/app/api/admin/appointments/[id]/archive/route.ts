import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { hasAdminPermission } from "@/lib/admin-permissions";
import { prisma } from "@/lib/prisma";

function errorResponse(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

function hasAllowedOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin) return true;

  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getAdminSession();
  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!(await hasAdminPermission(session, "appointments.archive"))) {
    return errorResponse("Randevuyu arşivlemek için yetkiniz yok.", 403);
  }
  if (!hasAllowedOrigin(request)) return errorResponse("Geçersiz istek kaynağı.", 403);

  const { id } = await context.params;
  if (!id.trim() || id.length > 100) return errorResponse("Geçerli bir randevu seçin.", 400);

  try {
    const archivedAt = new Date();
    const archived = await prisma.$transaction(async (tx) => {
      const result = await tx.appointment.updateMany({
        where: { id, archivedAt: null },
        data: { archivedAt },
      });
      if (result.count !== 1) return false;

      await tx.appointmentActionLog.create({
        data: {
          appointmentId: id,
          adminUserId: session.adminId,
          action: "ADMIN_ARCHIVE",
          details: "Randevu arşive alındı.",
        },
      });
      return true;
    });

    if (!archived) return errorResponse("Randevu bulunamadı veya zaten arşivlenmiş.", 404);

    return NextResponse.json({
      success: true,
      message: "Randevu arşive alındı.",
      id,
      archivedAt: archivedAt.toISOString(),
    });
  } catch (error) {
    console.error("Admin appointment archive failed:", error);
    return errorResponse("Randevu arşivlenemedi.", 500);
  }
}
