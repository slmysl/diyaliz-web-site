import { isIP } from "node:net";

const ALLOWED_PREFIXES = ["/api/", "/sanctum/", "/uploads/"] as const;

function normalizedHostname(hostname: string) {
  return hostname.toLowerCase().replace(/^\[|\]$/g, "");
}

function isLoopback(hostname: string) {
  const host = normalizedHostname(hostname);
  if (host === "localhost" || host === "::1") return true;
  if (isIP(host) !== 4) return false;
  return Number(host.split(".")[0]) === 127;
}

function isPrivateNetworkAddress(hostname: string) {
  const host = normalizedHostname(hostname);
  if (isIP(host) === 4) {
    const [first, second] = host.split(".").map(Number);
    return first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
  }
  return isIP(host) === 6 && /^(fc|fd)/i.test(host);
}

export function buildLaravelApiUrl(
  pathname: string,
  backendBaseUrl = process.env.LARAVEL_API_BASE_URL,
  runtimeEnvironment = process.env.NODE_ENV,
  allowHttpPrivateNetwork = process.env.LARAVEL_API_ALLOW_HTTP_PRIVATE_NETWORK === "true",
): URL | null {
  if (!backendBaseUrl?.trim()) return null;

  const base = new URL(backendBaseUrl);
  if (
    !["http:", "https:"].includes(base.protocol) ||
    base.username !== "" ||
    base.password !== "" ||
    base.search !== "" ||
    base.hash !== "" ||
    (base.pathname !== "/" && base.pathname !== "")
  ) {
    throw new Error("LARAVEL_API_BASE_URL must be an HTTP(S) origin without credentials or a path.");
  }

  if (
    runtimeEnvironment === "production" &&
    base.protocol === "http:" &&
    !isLoopback(base.hostname) &&
    !(allowHttpPrivateNetwork && isPrivateNetworkAddress(base.hostname))
  ) {
    throw new Error("HTTPS is required for production Laravel API origins outside loopback.");
  }

  if (
    !pathname.startsWith("/") ||
    !ALLOWED_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    throw new Error("Laravel backend path is outside the allowed API, Sanctum, and media prefixes.");
  }

  return new URL(pathname, base.origin);
}
