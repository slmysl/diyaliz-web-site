
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { hasAdminPermission } from "@/lib/admin-permissions";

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
  if (
    typeof data.question !== "string" ||
    !data.question.trim() ||
    data.question.trim().length > 500
  ) {
    return {
      error: "Soru zorunludur ve 500 karakteri aşamaz.",
    };
  }

  if (
    typeof data.answer !== "string" ||
    !data.answer.trim() ||
    data.answer.trim().length > 10000
  ) {
    return {
      error: "Cevap zorunludur ve 10000 karakteri aşamaz.",
    };
  }

  const sortOrder =
    data.sortOrder === undefined ? 0 : Number(data.sortOrder);

  if (
    !Number.isInteger(sortOrder) ||
    sortOrder < 0 ||
    sortOrder > 100000
  ) {
    return {
      error: "Sıralama 0-100000 arasında tam sayı olmalıdır.",
    };
  }

  const isPublished =
    data.isPublished === undefined ? true : data.isPublished;

  if (typeof isPublished !== "boolean") {
    return {
      error: "Yayın durumu geçersiz.",
    };
  }

  return {
    data: {
      question: data.question.trim(),
      answer: data.answer.trim(),
      sortOrder,
      isPublished,
    },
  };
}

// GET: SSS kayıtlarını listele
export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Oturum açmanız gerekiyor.", 401);
  }

  if (!(await hasAdminPermission(session, "faq.view"))) {
    return errorResponse("Bu işlem için yetkiniz yok.", 403);
  }

  try {
    const faqs = await prisma.fAQ.findMany({
      orderBy: [
        { sortOrder: "asc" },
        { createdAt: "desc" },
      ],
    });

    return NextResponse.json({
      success: true,
      faqs,
    });
  } catch (error) {
    console.error("Admin FAQ list failed:", error);

    return errorResponse(
      "Sorular yüklenemedi.",
      500,
    );
  }
}

// POST: Yeni soru ekle
export async function POST(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Oturum açmanız gerekiyor.", 401);
  }

  if (!(await hasAdminPermission(session, "faq.create"))) {
    return errorResponse(
      "Soru eklemek için yönetici yetkisi gerekiyor.",
      403,
    );
  }

  if (!hasAllowedOrigin(request)) {
    return errorResponse("Geçersiz istek kaynağı.", 403);
  }

  if (
    !request.headers
      .get("content-type")
      ?.includes("application/json")
  ) {
    return errorResponse(
      "İstek biçimi desteklenmiyor.",
      415,
    );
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
    const faq = await prisma.fAQ.create({
      data: validated.data,
    });

    return NextResponse.json(
      {
        success: true,
        faq,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Admin FAQ create failed:", error);

    return errorResponse(
      "Soru kaydedilemedi.",
      500,
    );
  }
}
