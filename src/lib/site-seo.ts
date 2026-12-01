import type { Metadata } from "next";

export const SITE_ORIGIN = "https://www.afyoncandiyaliz.com";

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article";
};

export function publicImageUrl(value: string): string | undefined {
  try {
    const url = new URL(value, SITE_ORIGIN);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

const absoluteUrl = (value: string) => new URL(value, SITE_ORIGIN).toString();

export function canonicalUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (normalizedPath === "/") return SITE_ORIGIN;
  return absoluteUrl(normalizedPath);
}

export function createPageMetadata({
  title,
  description,
  path,
  image = "/images/hero.jpg",
  type = "website",
}: PageMetadataOptions): Metadata {
  const canonical = canonicalUrl(path);
  const imageUrl = publicImageUrl(image) ?? absoluteUrl("/images/hero.jpg");

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Afyon Can Diyaliz",
      locale: "tr_TR",
      type,
      images: [{ url: imageUrl, alt: "Afyon Can Diyaliz sağlık merkezi" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

const TURKISH_DAY_TO_SCHEMA_DAY = new Map([
  ["Pazartesi", "Monday"],
  ["Salı", "Tuesday"],
  ["Çarşamba", "Wednesday"],
  ["Perşembe", "Thursday"],
  ["Cuma", "Friday"],
  ["Cumartesi", "Saturday"],
  ["Pazar", "Sunday"],
]);

const TURKISH_DAYS = [...TURKISH_DAY_TO_SCHEMA_DAY.keys()];

function validTime(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  return Boolean(match && Number(match[1]) <= 23 && Number(match[2]) <= 59);
}

export function parseOpeningHours(
  value: string | null | undefined,
): Array<{ dayOfWeek: string[]; opens: string; closes: string }> {
  if (!value) return [];

  const specifications: Array<{ dayOfWeek: string[]; opens: string; closes: string }> = [];

  for (const line of value.split(/\r?\n/)) {
    const match = /^(.+?)\s*:\s*(\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2})\s*$/.exec(line.trim());
    if (!match || !validTime(match[2]) || !validTime(match[3])) continue;

    const dayParts = match[1].split(/\s*[-–]\s*/).map((day) => day.trim());
    const startIndex = TURKISH_DAYS.indexOf(dayParts[0]);
    const endIndex = TURKISH_DAYS.indexOf(dayParts[1] ?? dayParts[0]);
    if (startIndex < 0 || endIndex < startIndex) continue;

    specifications.push({
      dayOfWeek: TURKISH_DAYS.slice(startIndex, endIndex + 1).map(
        (day) => TURKISH_DAY_TO_SCHEMA_DAY.get(day)!,
      ),
      opens: match[2],
      closes: match[3],
    });
  }

  return specifications;
}
