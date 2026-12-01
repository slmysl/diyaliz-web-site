
import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { fetchLaravelAdminJson, LaravelApiError } from "@/lib/laravel-admin-api";

const COOKIE_NAME = "afyoncan_admin_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

function getSecret(): Uint8Array {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || secret.length < 40) {
    throw new Error("ADMIN_SESSION_SECRET eksik veya gecersiz.");
  }

  return new TextEncoder().encode(secret);
}

export type AdminSession = {
  adminId: string;
  role: "SUPER_ADMIN" | "ADMIN" | "EDITOR";
};

export async function createAdminSession(
  adminId: string,
  role: AdminSession["role"],
): Promise<void> {
  const token = await new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecret());

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: typeof process !== "undefined" && process.env?.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (process.env.LARAVEL_API_BASE_URL?.trim()) {
    try {
      const response = await fetchLaravelAdminJson<{
        success: boolean;
        profile?: { id: string; role: AdminSession["role"]; isActive: boolean };
      }>("/api/admin/profile");
      const profile = response?.success ? response.profile : undefined;

      if (
        !profile?.isActive ||
        !["SUPER_ADMIN", "ADMIN", "EDITOR"].includes(profile.role)
      ) {
        return null;
      }

      return { adminId: profile.id, role: profile.role };
    } catch (error) {
      if (error instanceof LaravelApiError && [401, 403].includes(error.status)) {
        return null;
      }
      throw error;
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
    });

    if (!payload.sub) return null;

    const admin = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (!admin || !admin.isActive) return null;

    return {
      adminId: admin.id,
      role: admin.role,
    };
  } catch {
    return null;
  }
}

export async function deleteAdminSession(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: typeof process !== "undefined" && process.env?.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
