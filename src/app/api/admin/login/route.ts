
import { compare } from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createAdminSession } from "@/lib/admin-session";


export async function POST(request: NextRequest) {
  // Tarayıcıdan gelen isteğin aynı kaynaktan olduğundan emin ol.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (!origin || !host) {
    return NextResponse.json(
      { error: "Gecersiz istek." },
      { status: 403 },
    );
  }

  try {
    if (new URL(origin).host !== host) {
      return NextResponse.json(
        { error: "Gecersiz istek kaynagi." },
        { status: 403 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Gecersiz istek kaynagi." },
      { status: 403 },
    );
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json(
      { error: "Istek JSON formatinda olmali." },
      { status: 415 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Gecersiz JSON verisi." },
      { status: 400 },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("email" in body) ||
    !("password" in body) ||
    typeof body.email !== "string" ||
    typeof body.password !== "string"
  ) {
    return NextResponse.json(
      { error: "E-posta ve parola gereklidir." },
      { status: 400 },
    );
  }

  const email = body.email.trim().toLowerCase();
  const password = body.password;

  if (
    email.length > 254 ||
    password.length === 0 ||
    password.length > 200
  ) {
    return NextResponse.json(
      { error: "E-posta veya parola hatali." },
      { status: 400 },
    );
  }

  const admin = await prisma.adminUser.findUnique({
    where: { email },
    select: {
      id: true,
      passwordHash: true,
      role: true,
      isActive: true,
    },
  });

  // Kullanıcı bulunamadığında da aynı genel hata mesajını göster.
  if (!admin || !admin.isActive) {
    return NextResponse.json(
      { error: "E-posta veya parola hatali." },
      { status: 401 },
    );
  }

  const passwordMatches = await compare(password, admin.passwordHash);

  if (!passwordMatches) {
    return NextResponse.json(
      { error: "E-posta veya parola hatali." },
      { status: 401 },
    );
  }

  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  await createAdminSession(admin.id, admin.role);

  return NextResponse.json({
    success: true,
    admin: {
      id: admin.id,
      role: admin.role,
    },
  });
}
