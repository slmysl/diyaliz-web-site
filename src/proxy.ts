import { NextResponse, type NextRequest } from "next/server";
import { isIP } from "node:net";
import { buildLaravelApiUrl } from "@/lib/laravel-api-url";
import { forwardLaravelAdminResponse } from "@/lib/laravel-admin-api";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isAdminApiPath(pathname: string): boolean {
  return pathname === "/api/admin" || pathname.startsWith("/api/admin/");
}

function isLaravelRequiredPublicWrite(request: NextRequest): boolean {
  const path = request.nextUrl.pathname.replace(/\/+$/, "");
  return request.method.toUpperCase() === "POST" &&
    (path === "/api/appointments" || path === "/api/contact");
}

function getTrustedClientIp(request: NextRequest): string | null {
  const headerName = process.env.TRUSTED_CLIENT_IP_HEADER?.trim().toLowerCase();
  if (
    !headerName ||
    !/^x-[a-z0-9-]+$/.test(headerName) ||
    ["x-forwarded-for", "x-real-ip"].includes(headerName)
  ) return null;

  const value = request.headers.get(headerName);
  if (!value || value.trim() !== value || value.includes(",") || isIP(value) === 0) return null;
  const authority = value.includes(":") ? `[${value}]` : value;
  return new URL(`http://${authority}/`).hostname.replace(/^\[|\]$/g, "").toLowerCase();
}

export async function proxy(request: NextRequest): Promise<Response> {
  const backendBaseUrl = process.env.LARAVEL_API_BASE_URL;
  if (!backendBaseUrl?.trim()) {
    if (
      isAdminApiPath(request.nextUrl.pathname) &&
      UNSAFE_METHODS.has(request.method.toUpperCase())
    ) {
      return NextResponse.json(
        { success: false, error: "Laravel API yapılandırması gerekli." },
        { status: 503 },
      );
    }

    if (isLaravelRequiredPublicWrite(request)) {
      const message = "Laravel API yap\u0131land\u0131rmas\u0131 gerekli.";
      return NextResponse.json(
        request.nextUrl.pathname.startsWith("/api/contact")
          ? { success: false, message }
          : { success: false, error: message },
        { status: 503 },
      );
    }

    return NextResponse.next();
  }

  const target = buildLaravelApiUrl(
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
    backendBaseUrl,
  );
  if (!target) return NextResponse.next();

  const headers = new Headers(request.headers);
  // Client supplied forwarding headers are not evidence of the network peer.
  // A separately configured ingress header is trusted only when the edge proxy
  // removes client input and overwrites that header before it reaches Next.js.
  headers.delete("x-forwarded-for");
  headers.delete("x-real-ip");
  headers.delete("forwarded");
  const trustedClientIp = getTrustedClientIp(request);
  if (trustedClientIp) headers.set("x-forwarded-for", trustedClientIp);
  headers.set("x-forwarded-host", request.nextUrl.host);
  headers.set("x-forwarded-proto", request.nextUrl.protocol.replace(":", ""));
  headers.set("host", target.host);

  if (request.nextUrl.pathname.startsWith("/api/")) {
    headers.set("accept", "application/json");
  }

  if (UNSAFE_METHODS.has(request.method.toUpperCase())) {
    const xsrfToken = request.cookies.get("XSRF-TOKEN")?.value;
    if (xsrfToken) headers.set("x-xsrf-token", xsrfToken);
  }

  const hasBody = !["GET", "HEAD"].includes(request.method.toUpperCase());
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      ...(body === undefined ? {} : { body }),
      cache: "no-store",
      redirect: "manual",
    });
    return forwardLaravelAdminResponse(upstream);
  } catch {
    return NextResponse.json(
      { success: false, error: "Laravel API sunucusuna ulaşılamıyor." },
      { status: 502 },
    );
  }
}

export const config = {
  matcher: ["/api/:path*", "/sanctum/:path*", "/uploads/:path*"],
};
