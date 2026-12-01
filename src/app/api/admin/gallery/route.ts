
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
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateInput(data: Record<string, unknown>) {
  if (
    typeof data.title !== "string" ||
    !data.title.trim() ||
    data.title.trim().length > 200
  ) {
    return { error: "Görsel başlığı zorunludur ve 200 karakteri aşamaz." };
  }

  if (
    typeof data.imageUrl !== "string" ||
    !data.imageUrl.trim() ||
    data.imageUrl.length > 2000
  ) {
    return { error: "Geçerli bir görsel adresi girilmelidir." };
  }

  const imageUrl = data.imageUrl.trim();

  if (
    !imageUrl.startsWith("/uploads/gallery/") ||
    imageUrl.includes("..") ||
    imageUrl.includes("\\")
  ) {
    return { error: "Görsel adresi geçersiz." };
  }

  const description =
    typeof data.description === "string" ? data.description.trim() : "";

  const altText =
    typeof data.altText === "string" ? data.altText.trim() : "";

  if (description.length > 500) {
    return { error: "Açıklama en fazla 500 karakter olabilir." };
  }

  if (altText.length > 250) {
    return { error: "Alternatif metin en fazla 250 karakter olabilir." };
  }

  const sortOrder =
    data.sortOrder === undefined ? 0 : Number(data.sortOrder);

  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
    return { error: "Görsel sıralaması geçersiz." };
  }

  const isPublished =
    data.isPublished === undefined ? true : data.isPublished;

  if (typeof isPublished !== "boolean") {
    return { error: "Yayın durumu geçersiz." };
  }

  return {
    data: {
      title: data.title.trim(),
      imageUrl,
      description: description || null,
      altText: altText || null,
      sortOrder,
      isPublished,
    },
  };
}

export async function GET() {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Oturum açmanız gerekiyor.", 401);
  }

  if (!(await hasAdminPermission(session, "gallery.view"))) {
    return errorResponse("Bu işlem için yetkiniz yok.", 403);
  }

  try {
    const images = await prisma.galleryImage.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ success: true, images });
  } catch (error) {
    console.error("Admin gallery list failed:", error);
    return errorResponse("Galeri görselleri yüklenemedi.", 500);
  }
}

export async function POST(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse("Oturum açmanız gerekiyor.", 401);
  }

  if (!(await hasAdminPermission(session, "gallery.create"))) {
    return errorResponse("Galeriye görsel eklemek için yönetici yetkisi gerekiyor.", 403);
  }

  if (!hasAllowedOrigin(request)) {
    return errorResponse("Geçersiz istek kaynağı.", 403);
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return errorResponse("İstek biçimi desteklenmiyor.", 415);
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
    const image = await prisma.galleryImage.create({
      data: validated.data,
    });

    return NextResponse.json(
      { success: true, image },
      { status: 201 },
    );
  } catch (error) {
    console.error("Admin gallery create failed:", error);
    return errorResponse("Galeri görseli kaydedilemedi.", 500);
  }
}
