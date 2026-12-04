export const PLACEHOLDER_LOGO = "/images/logo-placeholder.svg";
export const DEFAULT_SITE_NAME = "Diyaliz Merkezi";

export type AdminBrand = { siteName: string; logoUrl: string };

// Laravel paneli marka bilgisini #admin-root[data-brand] üzerinde verir.
export function readAdminBrand(): AdminBrand {
  const fallback = { siteName: DEFAULT_SITE_NAME, logoUrl: PLACEHOLDER_LOGO };
  if (typeof document === "undefined") return fallback;
  try {
    const raw = document.getElementById("admin-root")?.getAttribute("data-brand");
    const brand = raw ? JSON.parse(raw) : null;
    const siteName = typeof brand?.siteName === "string" && brand.siteName.trim() ? brand.siteName.trim() : DEFAULT_SITE_NAME;
    const logoUrl = typeof brand?.logoUrl === "string" && brand.logoUrl.trim() ? brand.logoUrl.trim() : PLACEHOLDER_LOGO;
    return { siteName, logoUrl };
  } catch {
    return fallback;
  }
}

export function slugifyFilename(name: string): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
  const slug = name
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (c) => map[c])
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "diyaliz";
}
