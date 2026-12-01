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

function validateDoctorInput(data: Record<string, unknown>, partial = false) {
  const result: {
    name?: string;
    title?: string;
    specialty?: string | null;
    bio?: string | null;
    imageUrl?: string | null;
    sortOrder?: number;
    isPublished?: boolean;
  } = {};

  if (!partial || data.name !== undefined) {
    if (typeof data.name !== "string" || !data.name.trim() || data.name.trim().length > 150) {
      return { error: "Doktor adı zorunludur ve 150 karakteri aşamaz." };
    }
    result.name = data.name.trim();
  }

  if (!partial || data.title !== undefined) {
    if (typeof data.title !== "string" || !data.title.trim() || data.title.trim().length > 150) {
      return { error: "Unvan zorunludur ve 150 karakteri aşamaz." };
    }
    result.title = data.title.trim();
  }

  if (data.specialty !== undefined) {
    if (data.specialty !== null && typeof data.specialty !== "string") {
      return { error: "Uzmanlık alanı geçersiz." };
    }
    const specialty = typeof data.specialty === "string" ? data.specialty.trim() : "";
    if (specialty.length > 150) return { error: "Uzmanlık alanı en fazla 150 karakter olabilir." };
    result.specialty = specialty || null;
  }

  if (data.bio !== undefined) {
    if (data.bio !== null && typeof data.bio !== "string") return { error: "Biyografi geçersiz." };
    const bio = typeof data.bio === "string" ? data.bio.trim() : "";
    if (bio.length > 10000) return { error: "Biyografi en fazla 10000 karakter olabilir." };
    result.bio = bio || null;
  }

  if (data.imageUrl !== undefined) {
    if (data.imageUrl !== null && typeof data.imageUrl !== "string") {
      return { error: "Fotoğraf adresi geçersiz." };
    }
    const imageUrl = typeof data.imageUrl === "string" ? data.imageUrl.trim() : "";
    if (imageUrl.length > 2000) return { error: "Fotoğraf adresi çok uzun." };
    if (imageUrl) {
      try {
        const parsed = new URL(imageUrl, "http://localhost");
        const isRelative = imageUrl.startsWith("/") && !imageUrl.startsWith("//");
        if (!isRelative && !["http:", "https:"].includes(parsed.protocol)) {
          return { error: "Fotoğraf adresi http, https veya site içi / ile başlamalıdır." };
        }
      } catch {
        return { error: "Fotoğraf adresi geçersiz." };
      }
    }
    result.imageUrl = imageUrl || null;
  }

  if (data.sortOrder !== undefined) {
    if (typeof data.sortOrder !== "number" || !Number.isInteger(data.sortOrder) || data.sortOrder < 0 || data.sortOrder > 100000) {
      return { error: "Sıralama 0 ile 100000 arasında bir tam sayı olmalıdır." };
    }
    result.sortOrder = data.sortOrder;
  }

  if (data.isPublished !== undefined) {
    if (typeof data.isPublished !== "boolean") return { error: "Yayın durumu geçersiz." };
    result.isPublished = data.isPublished;
  }

  return { data: result };
}

/** Doktorları yönetim paneli için listeler. */
export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!(await hasAdminPermission(session, "doctors.view"))) {
    return errorResponse("Bu işlem için yetkiniz yok.", 403);
  }

  const q = request.nextUrl.searchParams.get("q")?.trim().slice(0, 100);
  const published = request.nextUrl.searchParams.get("published");

  try {
    const doctors = await prisma.doctor.findMany({
      where: {
        ...(q ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { title: { contains: q, mode: "insensitive" } },
            { specialty: { contains: q, mode: "insensitive" } },
          ],
        } : {}),
        ...(published === "true" ? { isPublished: true } : {}),
        ...(published === "false" ? { isPublished: false } : {}),
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ success: true, doctors });
  } catch (error) {
    console.error("Admin doctors list failed:", error);
    return errorResponse("Doktorlar şu anda yüklenemiyor.", 500);
  }
}

/** Yeni doktor kaydı oluşturur. */
export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);
  if (!(await hasAdminPermission(session, "doctors.create"))) {
    return errorResponse("Doktor eklemek için yönetici yetkisi gerekiyor.", 403);
  }
  if (!hasAllowedOrigin(request)) return errorResponse("Geçersiz istek kaynağı.", 403);
  if (!isJsonRequest(request)) return errorResponse("İstek biçimi desteklenmiyor.", 415);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Geçersiz JSON içeriği.", 400);
  }
  if (!isRecord(body)) return errorResponse("Geçersiz istek.", 400);

  const validated = validateDoctorInput(body);
  if ("error" in validated || !("data" in validated) || !validated.data) {
    const message =
    "error" in validated && typeof validated.error === "string"
    ? validated.error
    : "Doktor bilgileri geçersiz.";

    return errorResponse(message, 400);
  }

  try {
    const doctor = await prisma.doctor.create({
      data: {
        name: validated.data.name!,
        title: validated.data.title!,
        ...(validated.data.specialty !== undefined ? { specialty: validated.data.specialty } : {}),
        ...(validated.data.bio !== undefined ? { bio: validated.data.bio } : {}),
        ...(validated.data.imageUrl !== undefined ? { imageUrl: validated.data.imageUrl } : {}),
        ...(validated.data.sortOrder !== undefined ? { sortOrder: validated.data.sortOrder } : {}),
        ...(validated.data.isPublished !== undefined ? { isPublished: validated.data.isPublished } : {}),
      },
    });
    return NextResponse.json({ success: true, doctor }, { status: 201 });
  } catch (error) {
    console.error("Admin doctor create failed:", error);
    return errorResponse("Doktor kaydı oluşturulamadı.", 500);
  }
}
