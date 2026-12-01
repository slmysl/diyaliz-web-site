
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import {
  getRolePermissions,
  normalizePermissions,
} from "@/lib/admin-permissions";

type ManagedRole = "ADMIN" | "EDITOR";

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host");

  if (!origin || !host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function requireSuperAdmin() {
  const session = await getAdminSession();

  if (!session || session.role !== "SUPER_ADMIN") {
    return null;
  }

  return session;
}

export async function GET() {
  try {
    const session = await requireSuperAdmin();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Bu işlem için Süper Yönetici yetkisi gerekir." },
        { status: 403 },
      );
    }

    const [adminPermissions, editorPermissions] = await Promise.all([
      getRolePermissions("ADMIN"),
      getRolePermissions("EDITOR"),
    ]);

    return NextResponse.json({
      success: true,
      permissions: {
        ADMIN: adminPermissions,
        EDITOR: editorPermissions,
      },
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Rol izinleri yükleme hatası:", error);

    return NextResponse.json(
      { success: false, error: "Yetki bilgileri yüklenemedi." },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await requireSuperAdmin();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Bu işlem için Süper Yönetici yetkisi gerekir." },
        { status: 403 },
      );
    }

    if (!isSameOrigin(request)) {
      return NextResponse.json(
        { success: false, error: "Geçersiz istek kaynağı." },
        { status: 403 },
      );
    }

    if (!request.headers.get("content-type")?.includes("application/json")) {
      return NextResponse.json(
        { success: false, error: "İstek JSON formatında olmalıdır." },
        { status: 415 },
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: "Geçersiz istek verisi." },
        { status: 400 },
      );
    }

    const role = body.role as ManagedRole;

    if (role !== "ADMIN" && role !== "EDITOR") {
      return NextResponse.json(
        { success: false, error: "Geçersiz yönetici rolü." },
        { status: 400 },
      );
    }

    if (
      !body.permissions ||
      typeof body.permissions !== "object" ||
      Array.isArray(body.permissions)
    ) {
      return NextResponse.json(
        { success: false, error: "İzin bilgileri geçersiz." },
        { status: 400 },
      );
    }

    const permissions = normalizePermissions(body.permissions);

    await prisma.adminRolePermission.upsert({
      where: { role },
      create: {
        role,
        permissions,
      },
      update: {
        permissions,
      },
    });

    return NextResponse.json({
      success: true,
      message: `${role === "ADMIN" ? "Yönetici" : "Editör"} izinleri kaydedildi.`,
      permissions,
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("Rol izinleri kaydetme hatası:", error);

    return NextResponse.json(
      { success: false, error: "Yetki bilgileri kaydedilemedi." },
      { status: 500 },
    );
  }
}
