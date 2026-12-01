
import { NextRequest, NextResponse } from "next/server";
import { deleteAdminSession } from "@/lib/admin-session";


export async function POST(request: NextRequest) {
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

  await deleteAdminSession();

  return NextResponse.json({ success: true });
}
