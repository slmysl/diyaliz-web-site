import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { hasAdminPermission } from "@/lib/admin-permissions";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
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

function isJsonRequest(request: NextRequest) {
  return request.headers.get("content-type")?.includes("application/json") ?? false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validatePatch(data: Record<string, unknown>) {
  const result: {
    name?: string;
    title?: string;
    specialty?: string | null;
    bio?: string | null;
    imageUrl?: string | null;
    sortOrder?: number;
    isPublished?: boolean;
  } = {};

  if (Object.keys(data).length === 0) return { error: "Güncellenecek alan bulunamadı." };

  if (data.name !== undefined) {
    if (typeof data.name !== "string" || !data.name.trim() || data.name.trim().length > 150) return { error: "Doktor adı geçersiz." };
    result.name = data.name.trim();
  }
  if (data.title !== undefined) {
    if (typeof data.title !== "string" || !data.title.trim() || data.title.trim().length > 150) return { error: "Unvan geçersiz." };
    result.title = data.title.trim();
  }
  if (data.specialty !== undefined) {
    if (data.specialty !== null && typeof data.specialty !== "string") return { error: "Uzmanlık alanı geçersiz." };
    const value = typeof data.specialty === "string" ? data.specialty.trim() : "";
    if (value.length > 150) return { error: "Uzmanlık alanı en fazla 150 karakter olabilir." };
    result.specialty = value || null;
  }
  if (data.bio !== undefined) {
    if (data.bio !== null && typeof data.bio !== "string") return { error: "Biyografi geçersiz." };
    const value = typeof data.bio === "string" ? data.bio.trim() : "";
    if (value.length > 10000) return { error: "Biyografi en fazla 10000 karakter olabilir." };
    result.bio = value || null;
  }
  if (data.imageUrl !== undefined) {
    if (data.imageUrl !== null && typeof data.imageUrl !== "string") return { error: "Fotoğraf adresi geçersiz." };
    const value = typeof data.imageUrl === "string" ? data.imageUrl.trim() : "";
    if (value.length > 2000) return { error: "Fotoğraf adresi çok uzun." };
    if (value) {
      try {
        const parsed = new URL(value, "http://localhost");
        const isRelative = value.startsWith("/") && !value.startsWith("//");
        if (!isRelative && !["http:", "https:"].includes(parsed.protocol)) return { error: "Fotoğraf adresi http, https veya site içi / ile başlamalıdır." };
      } catch {
        return { error: "Fotoğraf adresi geçersiz." };
      }
    }
    result.imageUrl = value || null;
  }
  if (data.sortOrder !== undefined) {
    if (typeof data.sortOrder !== "number" || !Number.isInteger(data.sortOrder) || data.sortOrder < 0 || data.sortOrder > 100000) return { error: "Sıralama 0 ile 100000 arasında bir tam sayı olmalıdır." };
    result.sortOrder = data.sortOrder;
  }
  if (data.isPublished !== undefined) {
    if (typeof data.isPublished !== "boolean") return { error: "Yayın durumu geçersiz." };
    result.isPublished = data.isPublished;
  }

  return { data: result };
}

type RouteContext = { params: Promise<{ id: string }> };

/** Doktor bilgilerini günceller. */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!(await hasAdminPermission(session, "doctors.edit"))) return errorResponse("Doktor düzenlemek için yönetici yetkisi gerekiyor.", 403);
  if (!hasAllowedOrigin(request)) return errorResponse("Geçersiz istek kaynağı.", 403);
  if (!isJsonRequest(request)) return errorResponse("İstek biçimi desteklenmiyor.", 415);

  const { id } = await context.params;
  if (!id || id.length > 100) return errorResponse("Geçerli bir doktor seçin.", 400);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Geçersiz JSON içeriği.", 400);
  }
  if (!isRecord(body)) return errorResponse("Geçersiz istek.", 400);

  const validated = validatePatch(body);
  if ("error" in validated || !("data" in validated) || !validated.data) {
  const message =
    "error" in validated && typeof validated.error === "string"
      ? validated.error
      : "Doktor bilgileri geçersiz.";

    return errorResponse(message, 400);
    }

  try {
    const existing = await prisma.doctor.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return errorResponse("Doktor bulunamadı.", 404);

    const doctor = await prisma.doctor.update({
      where: { id },
      data: validated.data,
    });
    return NextResponse.json({ success: true, doctor });
  } catch (error) {
    console.error("Admin doctor update failed:", error);
    return errorResponse("Doktor bilgileri güncellenemedi.", 500);
  }
}

/** Doktor kaydını siler. Bu işlem geri alınamaz. */
export async function DELETE(request: NextRequest, context: RouteContext) {
  const session = await getAdminSession();
  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!(await hasAdminPermission(session, "doctors.delete"))) return errorResponse("Doktor silmek için yönetici yetkisi gerekiyor.", 403);
  if (!hasAllowedOrigin(request)) return errorResponse("Geçersiz istek kaynağı.", 403);

  const { id } = await context.params;
  if (!id || id.length > 100) return errorResponse("Geçerli bir doktor seçin.", 400);

  try {
    const existing = await prisma.doctor.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return errorResponse("Doktor bulunamadı.", 404);

    await prisma.doctor.delete({ where: { id } });
    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("Admin doctor delete failed:", error);
    return errorResponse("Doktor silinemedi.", 500);
  }
}
