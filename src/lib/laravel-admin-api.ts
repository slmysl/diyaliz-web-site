import { cookies, headers } from "next/headers";
import { fetchLaravelApiJson, LaravelApiError } from "@/lib/laravel-api-fetch";
export { LaravelApiError };

/** Preserve Laravel's response contract, including non-JSON and error bodies. */
export function forwardLaravelAdminResponse(response: Response): Response {
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

export async function fetchLaravelAdminJson<T>(pathname: string): Promise<T | null> {
  const cookieStore = await cookies();
  const requestHeaders = await headers();
  const cookieHeader = cookieStore
    .getAll()
    .map(({ name, value }) => `${name}=${value}`)
    .join("; ");
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host");
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    "http";
  const incomingOrigin = requestHeaders.get("origin");
  const incomingReferer = requestHeaders.get("referer");
  const origin =
    incomingOrigin ??
    (incomingReferer ? new URL(incomingReferer).origin : null) ??
    (host ? `${protocol}://${host}` : null);
  const headersToForward = new Headers();
  if (cookieHeader) {
    headersToForward.set("Cookie", cookieHeader);
  }
  if (origin) {
    headersToForward.set("Origin", origin);
    headersToForward.set("Referer", `${origin}/`);
  }
  return fetchLaravelApiJson<T>(pathname, {
    headers: headersToForward,
  });
}
