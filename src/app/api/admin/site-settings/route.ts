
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

  if (!origin) return true;

  const host = request.headers.get("host");

  if (!host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

function cleanString(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null;

  const cleaned = value.trim();

  if (cleaned.length > maxLength) return null;

  return cleaned || null;
}

async function getSettingsForRead() {
  const settings = await prisma.siteSettings.findUnique({
    where: { id: "main" },
  });

  return settings ?? {
    id: "main",
    siteName: "Afyon Can Diyaliz",
    phone: null,
    email: null,
    address: null,
    mapUrl: null,
    workingHours: null,
    updatedAt: null,
  };
}

export async function GET() {
  try {
    const session = await getAdminSession();

    if (!session) {
      return errorResponse("Oturum açmanız gerekiyor.", 401);
    }

    if (!(await hasAdminPermission(session, "site-settings.view"))) {
      return errorResponse("Bu işlem için yetkiniz bulunmuyor.", 403);
    }

    const settings = await getSettingsForRead();

    return NextResponse.json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error("Admin site settings GET error:", error);

    return errorResponse("Site ayarları yüklenemedi.", 500);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getAdminSession();

    if (!session) {
      return errorResponse("Oturum açmanız gerekiyor.", 401);
    }

    if (!(await hasAdminPermission(session, "site-settings.edit"))) {
      return errorResponse("Site ayarlarını değiştirme yetkiniz yok.", 403);
    }

    if (!hasAllowedOrigin(request)) {
      return errorResponse("Geçersiz istek kaynağı.", 403);
    }

    if (!request.headers.get("content-type")?.includes("application/json")) {
      return errorResponse("Geçersiz içerik türü.", 415);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse("Geçersiz JSON verisi.", 400);
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return errorResponse("Geçersiz ayar verisi.", 400);
    }

    const data = body as Record<string, unknown>;

    const siteName = cleanString(data.siteName, 150);
    const phone = cleanString(data.phone, 50);
    const email = cleanString(data.email, 254);
    const address = cleanString(data.address, 1000);
    const mapUrl = cleanString(data.mapUrl, 2000);
    const workingHours = cleanString(data.workingHours, 2000);

    function validateOptionalString(
    data: Record<string, unknown>,
    field: string,
    maxLength: number,
    ) {
    const value = data[field];

    return (
        value === undefined ||
        value === null ||
        (typeof value === "string" && value.length <= maxLength)
    );
    }

    if (!siteName) {
      return errorResponse("Site adı zorunludur.", 400);
    }

    if (data.siteName !== undefined && siteName === null) {
      return errorResponse("Site adı geçersiz.", 400);
    }

    if (data.phone !== undefined && data.phone !== null && typeof data.phone !== "string") {
      return errorResponse("Telefon bilgisi geçersiz.", 400);
    }

    if (data.email !== undefined && data.email !== null && typeof data.email !== "string") {
      return errorResponse("E-posta bilgisi geçersiz.", 400);
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return errorResponse("Geçerli bir e-posta adresi girin.", 400);
    }

    if (data.address !== undefined && data.address !== null && typeof data.address !== "string") {
      return errorResponse("Adres bilgisi geçersiz.", 400);
    }

    if (data.mapUrl !== undefined && data.mapUrl !== null && typeof data.mapUrl !== "string") {
      return errorResponse("Harita bağlantısı geçersiz.", 400);
    }

    if (mapUrl) {
      try {
        const parsedUrl = new URL(mapUrl);

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          return errorResponse("Harita bağlantısı http veya https olmalıdır.", 400);
        }
      } catch {
        return errorResponse("Geçerli bir harita bağlantısı girin.", 400);
      }
    }

    if (
      data.workingHours !== undefined &&
      data.workingHours !== null &&
      typeof data.workingHours !== "string"
    ) {
      return errorResponse("Çalışma saatleri bilgisi geçersiz.", 400);
    }

    const settings = await prisma.siteSettings.upsert({
      where: { id: "main" },
      update: {
        siteName,
        phone,
        email,
        address,
        mapUrl,
        workingHours,
      },
      create: {
        id: "main",
        siteName,
        phone,
        email,
        address,
        mapUrl,
        workingHours,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Site ayarları başarıyla kaydedildi.",
      settings,
    });
  } catch (error) {
    console.error("Admin site settings PUT error:", error);

    return errorResponse("Site ayarları kaydedilemedi.", 500);
  }
}
