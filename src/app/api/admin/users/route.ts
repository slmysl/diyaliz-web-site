import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-session";
import { canManageAdminUsers, canViewAdminUsers } from "@/lib/admin-user-access";


const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR"] as const;
type AdminRole = (typeof ROLES)[number];

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, error: message },
    { status },
  );
}

function hasAllowedOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (!origin || !host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function checkAdminAccess(manage = false) {
  const session = await getAdminSession();

  if (!session) {
    return {
      session: null,
      error: errorResponse("Oturum bulunamadı.", 401),
    };
  }

  const allowed = manage
    ? canManageAdminUsers(session.role)
    : canViewAdminUsers(session.role);

  if (!allowed) {
    return {
      session: null,
      error: errorResponse("Bu işlem için Süper Yönetici yetkisi gerekiyor.", 403),
    };
  }

  return { session, error: null };
}

export async function GET() {
  try {
    const auth = await checkAdminAccess();

    if (auth.error) return auth.error;

    const admins = await prisma.adminUser.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      currentAdminId: auth.session!.adminId,
      admins,
    });
  } catch (error) {
    console.error("Yönetici listeleme hatası:", error);
    return errorResponse("Yöneticiler yüklenirken sunucu hatası oluştu.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await checkAdminAccess(true);

    if (auth.error) return auth.error;

    if (!hasAllowedOrigin(request)) {
      return errorResponse("Geçersiz istek kaynağı.", 403);
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return errorResponse("Geçersiz istek verisi.", 400);
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string"
      ? body.email.trim().toLowerCase()
      : "";
    const password = typeof body.password === "string" ? body.password : "";
    const role = body.role as AdminRole;

    if (name.length < 2 || name.length > 100) {
      return errorResponse("Ad soyad 2-100 karakter arasında olmalıdır.", 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return errorResponse("Geçerli bir e-posta adresi girin.", 400);
    }

    if (password.length < 10 || password.length > 200) {
      return errorResponse("Şifre en az 10 karakter olmalıdır.", 400);
    }

    if (!ROLES.includes(role)) {
      return errorResponse("Geçersiz yönetici rolü.", 400);
    }

    const existing = await prisma.adminUser.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return errorResponse("Bu e-posta adresi zaten kayıtlı.", 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await prisma.adminUser.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      { success: true, admin },
      { status: 201 },
    );
  } catch (error) {
    console.error("Yönetici oluşturma hatası:", error);
    return errorResponse("Yönetici oluşturulurken sunucu hatası oluştu.", 500);
  }
}
