import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-session";
import { wouldRemoveLastActiveSuperAdmin } from "@/lib/admin-user-access";

const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR"] as const;
type AdminRole = (typeof ROLES)[number];

type RouteContext = {
  params: Promise<{ id: string }>;
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status });
}

function hasAllowedOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (!origin || !host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function requireSuperAdmin() {
  const session = await getAdminSession();

  if (!session) {
    return {
      session: null,
      response: jsonError("Oturum bulunamadı. Lütfen tekrar giriş yapın.", 401),
    };
  }

  if (session.role !== "SUPER_ADMIN") {
    return {
      session: null,
      response: jsonError("Bu işlem için Süper Yönetici yetkisi gerekiyor.", 403),
    };
  }

  return { session, response: null };
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.response) return auth.response;

    if (!hasAllowedOrigin(request)) {
      return jsonError("Geçersiz istek kaynağı.", 403);
    }

    const { id } = await context.params;

    if (!id) {
      return jsonError("Yönetici kimliği bulunamadı.", 400);
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return jsonError("Geçersiz istek verisi.", 400);
    }

    const existing = await prisma.adminUser.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (!existing) {
      return jsonError("Yönetici bulunamadı.", 404);
    }

    const data: {
      name?: string;
      email?: string;
      role?: AdminRole;
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 100) {
        return jsonError("Ad soyad 2-100 karakter arasında olmalıdır.", 400);
      }

      data.name = body.name.trim();
    }

    if (body.email !== undefined) {
      if (typeof body.email !== "string") {
        return jsonError("Geçersiz e-posta adresi.", 400);
      }

      const email = body.email.trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 190) {
        return jsonError("Geçerli bir e-posta adresi girin.", 400);
      }

      const emailOwner = await prisma.adminUser.findUnique({
        where: { email },
        select: { id: true },
      });

      if (emailOwner && emailOwner.id !== id) {
        return jsonError("Bu e-posta adresi başka bir yönetici tarafından kullanılıyor.", 409);
      }

      data.email = email;
    }

    if (body.role !== undefined) {
      if (typeof body.role !== "string" || !ROLES.includes(body.role as AdminRole)) {
        return jsonError("Geçersiz yönetici rolü.", 400);
      }

      data.role = body.role as AdminRole;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return jsonError("Hesap durumu geçersiz.", 400);
      }

      data.isActive = body.isActive;
    }

    if (body.password !== undefined && body.password !== "") {
      if (
        typeof body.password !== "string" ||
        body.password.length < 10 ||
        body.password.length > 200
      ) {
        return jsonError("Yeni şifre en az 10, en fazla 200 karakter olmalıdır.", 400);
      }

      data.passwordHash = await bcrypt.hash(body.password, 12);
    }

    const nextRole = data.role ?? existing.role;
    const nextActive = data.isActive ?? existing.isActive;

    // Kullanıcı kendi hesabını devre dışı bırakamaz veya rolünü değiştiremez.
    if (id === auth.session!.adminId) {
      if (data.role !== undefined && data.role !== existing.role) {
        return jsonError("Kendi yönetici rolünüzü değiştiremezsiniz.", 400);
      }

      if (data.isActive === false) {
        return jsonError("Kendi hesabınızı devre dışı bırakamazsınız.", 400);
      }
    }

    const removesActiveSuperAdmin =
      existing.role === "SUPER_ADMIN" &&
      existing.isActive &&
      (nextRole !== "SUPER_ADMIN" || !nextActive);

    if (removesActiveSuperAdmin) {
      const updated = await prisma.$transaction(
        async (tx) => {
          const activeSuperAdminCount = await tx.adminUser.count({
            where: {
              role: "SUPER_ADMIN",
              isActive: true,
            },
          });

          if (wouldRemoveLastActiveSuperAdmin(
            existing.role,
            existing.isActive,
            nextRole,
            nextActive,
            activeSuperAdminCount,
          )) {
            throw new Error("LAST_ACTIVE_SUPER_ADMIN");
          }

          return tx.adminUser.update({
            where: { id },
            data,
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
        },
        { isolationLevel: "Serializable" },
      );

      return NextResponse.json({ success: true, admin: updated });
    }

    const updated = await prisma.adminUser.update({
      where: { id },
      data,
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

    return NextResponse.json({ success: true, admin: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "LAST_ACTIVE_SUPER_ADMIN") {
      return jsonError("Sistemde en az bir aktif Süper Yönetici bulunmalıdır.", 400);
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return jsonError("Bu e-posta adresi zaten kayıtlı.", 409);
    }

    console.error("Yönetici güncelleme API hatası:", error);
    return jsonError("Yönetici güncellenirken sunucu hatası oluştu.", 500);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const auth = await requireSuperAdmin();
    if (auth.response) return auth.response;

    if (!hasAllowedOrigin(request)) {
      return jsonError("Geçersiz istek kaynağı.", 403);
    }

    const { id } = await context.params;
    if (!id) return jsonError("Yönetici kimliği bulunamadı.", 400);

    if (id === auth.session!.adminId) {
      return jsonError("Kendi hesabınızı silemezsiniz.", 403);
    }

    const existing = await prisma.adminUser.findUnique({
      where: { id },
      select: { id: true, role: true, isActive: true },
    });

    if (!existing) return jsonError("Yönetici bulunamadı.", 404);

    if (existing.role === "SUPER_ADMIN" && existing.isActive) {
      await prisma.$transaction(
        async (tx) => {
          const activeSuperAdminCount = await tx.adminUser.count({
            where: { role: "SUPER_ADMIN", isActive: true },
          });

          if (wouldRemoveLastActiveSuperAdmin(
            existing.role,
            existing.isActive,
            existing.role,
            false,
            activeSuperAdminCount,
          )) {
            throw new Error("LAST_ACTIVE_SUPER_ADMIN");
          }

          await tx.adminUser.delete({ where: { id } });
        },
        { isolationLevel: "Serializable" },
      );
    } else {
      await prisma.adminUser.delete({ where: { id } });
    }

    return NextResponse.json({ success: true, message: "Yönetici silindi." });
  } catch (error) {
    if (error instanceof Error && error.message === "LAST_ACTIVE_SUPER_ADMIN") {
      return jsonError("Sistemde en az bir aktif Süper Yönetici bulunmalıdır.", 400);
    }

    console.error("Yönetici silme API hatası:", error);
    return jsonError("Yönetici silinirken sunucu hatası oluştu.", 500);
  }
}
