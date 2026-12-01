/** Validates a serialized Origin against the effective request scheme and Host. */
export function hasSameOrigin(
  origin: string | null,
  requestUrl: string,
  hostHeader: string | null,
): boolean {
  if (!origin || !hostHeader || origin.trim() !== origin || hostHeader.trim() !== hostHeader) {
    return false;
  }

  try {
    const request = new URL(requestUrl);
    if (request.protocol !== "http:" && request.protocol !== "https:") return false;
    if (/[\s/?#@\\,]/.test(hostHeader) || !hasValidAuthorityPort(hostHeader)) return false;

    const requestHostOrigin = new URL(`${request.protocol}//${hostHeader}`);
    if (requestHostOrigin.username || requestHostOrigin.password) return false;
    if (!/^https?:\/\/[^/?#]+$/i.test(origin) || /[\\\s]/.test(origin)) return false;
    const authority = origin.slice(origin.indexOf("://") + 3);
    if (!hasValidAuthorityPort(authority)) return false;

    const parsedOrigin = new URL(origin);
    if (
      (parsedOrigin.protocol !== "http:" && parsedOrigin.protocol !== "https:") ||
      parsedOrigin.username ||
      parsedOrigin.password
    ) {
      return false;
    }

    return request.origin === requestHostOrigin.origin && parsedOrigin.origin === requestHostOrigin.origin;
  } catch {
    return false;
  }
}

function hasValidAuthorityPort(authority: string): boolean {
  if (authority.startsWith("[")) {
    const closingBracket = authority.indexOf("]");
    if (closingBracket < 0) return false;
    const suffix = authority.slice(closingBracket + 1);
    return suffix === "" || isValidPortSuffix(suffix);
  }

  const colon = authority.indexOf(":");
  if (colon < 0) return true;
  if (colon !== authority.lastIndexOf(":")) return false;
  return isValidPortSuffix(authority.slice(colon));
}

function isValidPortSuffix(suffix: string): boolean {
  if (!/^:\d+$/.test(suffix)) return false;
  const port = Number(suffix.slice(1));
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}
