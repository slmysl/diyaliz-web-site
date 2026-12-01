import { NextResponse } from "next/server";

/** Public contact submissions are handled by Laravel through src/proxy.ts only. */
export async function POST() {
  return NextResponse.json(
    { success: false, message: "Laravel ileti\u015fim API'si yap\u0131land\u0131r\u0131lmal\u0131d\u0131r." },
    { status: 503 },
  );
}
