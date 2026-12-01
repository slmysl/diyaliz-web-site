
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { hasAdminPermission } from "@/lib/admin-permissions";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, error: message },
    { status },
  );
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function validateInput(data: Record<string, unknown>) {
  const result: {
    question?: string;
    answer?: string;
    sortOrder?: number;
    isPublished?: boolean;
  } = {};

  if ("question" in data) {
    if (
      typeof data.question !== "string" ||
      !data.question.trim() ||
      data.question.trim().length > 500
    ) {
      return { error: "Soru zorunludur ve 500 karakteri aşamaz." };
    }

    result.question = data.question.trim();
  }

  if ("answer" in data) {
    if (
      typeof data.answer !== "string" ||
      !data.answer.trim() ||
      data.answer.trim().length > 10000
    ) {
      return { error: "Cevap zorunludur ve 10000 karakteri aşamaz." };
    }

    result.answer = data.answer.trim();
  }

  if ("sortOrder" in data) {
    const sortOrder = Number(data.sortOrder);

    if (
      !Number.isInteger(sortOrder) ||
      sortOrder < 0 ||
      sortOrder > 100000
    ) {
      return {
        error: "Sıralama 0-100000 arasında tam sayı olmalıdır.",
      };
    }

    result.sortOrder = sortOrder;
  }

  if ("isPublished" in data) {
    if (typeof data.isPublished !== "boolean") {
      return { error: "Yayın durumu geçersiz." };
    }

    result.isPublished = data.isPublished;
  }

  if (Object.keys(result).length === 0) {
    return { error: "Güncellenecek bir alan gönderilmedi." };
  }

  return { data: result };
}

// PATCH: SSS kaydını güncelle
export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Oturum açmanız gerekiyor.", 401);
  }

  if (!(await hasAdminPermission(session, "faq.edit"))) {
    return errorResponse("Bu işlem için yetkiniz yok.", 403);
  }

  if (!hasAllowedOrigin(request)) {
    return errorResponse("Geçersiz istek kaynağı.", 403);
  }

  if (
    !request.headers
      .get("content-type")
      ?.includes("application/json")
  ) {
    return errorResponse("İstek biçimi desteklenmiyor.", 415);
  }

  const { id } = await context.params;

  if (!id?.trim()) {
    return errorResponse("Geçersiz soru kimliği.", 400);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return errorResponse("Geçersiz JSON içeriği.", 400);
  }

  if (!isRecord(body)) {
    return errorResponse("Geçersiz istek.", 400);
  }

  const validated = validateInput(body);

  if ("error" in validated && typeof validated.error === "string") {
  return errorResponse(validated.error, 400);
}

  try {
    const existing = await prisma.fAQ.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return errorResponse("Soru bulunamadı.", 404);
    }

    const faq = await prisma.fAQ.update({
      where: { id },
      data: validated.data,
    });

    return NextResponse.json({
      success: true,
      faq,
    });
  } catch (error) {
    console.error("Admin FAQ update failed:", error);

    return errorResponse("Soru güncellenemedi.", 500);
  }
}

// DELETE: SSS kaydını sil
export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Oturum açmanız gerekiyor.", 401);
  }

  if (!(await hasAdminPermission(session, "faq.delete"))) {
    return errorResponse("Bu işlem için yetkiniz yok.", 403);
  }

  if (!hasAllowedOrigin(request)) {
    return errorResponse("Geçersiz istek kaynağı.", 403);
  }

  const { id } = await context.params;

  if (!id?.trim()) {
    return errorResponse("Geçersiz soru kimliği.", 400);
  }

  try {
    const existing = await prisma.fAQ.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return errorResponse("Soru bulunamadı.", 404);
    }

    await prisma.fAQ.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Soru başarıyla silindi.",
    });
  } catch (error) {
    console.error("Admin FAQ delete failed:", error);

    return errorResponse("Soru silinemedi.", 500);
  }
}
