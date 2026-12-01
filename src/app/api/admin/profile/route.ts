import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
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

export async function GET() {
  const session = await getAdminSession();
  if (!session) return errorResponse("Oturum bulunamadı.", 401);

  const profile = await prisma.adminUser.findUnique({
    where: { id: session.adminId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
    },
  });

  if (!profile || !profile.isActive) return errorResponse("Oturum bulunamadı.", 401);
  return NextResponse.json({ success: true, profile });
}

export async function PATCH(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return errorResponse("Oturum bulunamadı.", 401);
  if (!hasAllowedOrigin(request)) return errorResponse("Geçersiz istek kaynağı.", 403);

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return errorResponse("Geçersiz istek verisi.", 400);
  }

  if ("id" in body || "role" in body || "isActive" in body || "adminId" in body) {
    return errorResponse("Profil isteğinde yetki alanları değiştirilemez.", 403);
  }

  const data: { name?: string; email?: string; passwordHash?: string } = {};

  if (body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 100) {
      return errorResponse("Ad soyad 2-100 karakter arasında olmalıdır.", 400);
    }
    data.name = body.name.trim();
  }

  if (body.email !== undefined) {
    if (typeof body.email !== "string") return errorResponse("Geçersiz e-posta adresi.", 400);
    const email = body.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) {
      return errorResponse("Geçerli bir e-posta adresi girin.", 400);
    }

    const owner = await prisma.adminUser.findUnique({ where: { email }, select: { id: true } });
    if (owner && owner.id !== session.adminId) {
      return errorResponse("Bu e-posta adresi başka bir yönetici tarafından kullanılıyor.", 409);
    }
    data.email = email;
  }

  const passwordProvided = body.currentPassword !== undefined || body.newPassword !== undefined;
  if (passwordProvided) {
    if (
      typeof body.currentPassword !== "string" ||
      typeof body.newPassword !== "string" ||
      body.newPassword.length < 10 ||
      body.newPassword.length > 200
    ) {
      return errorResponse("Mevcut şifrenizi ve en az 10 karakterlik yeni şifrenizi girin.", 400);
    }

    const current = await prisma.adminUser.findUnique({
      where: { id: session.adminId },
      select: { passwordHash: true },
    });
    if (!current || !(await bcrypt.compare(body.currentPassword, current.passwordHash))) {
      return errorResponse("Mevcut şifreniz hatalı.", 403);
    }

    data.passwordHash = await bcrypt.hash(body.newPassword, 12);
  }

  if (Object.keys(data).length === 0) return errorResponse("Güncellenecek bilgi bulunamadı.", 400);

  const profile = await prisma.adminUser.update({
    where: { id: session.adminId },
    data,
    select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true },
  });

  return NextResponse.json({ success: true, profile });
}
