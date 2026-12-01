
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { BlogPostStatus } from "@prisma/client";
import { hasAdminPermission } from "@/lib/admin-permissions";

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { success: false, error: message },
    { status },
  );
}

function hasAllowedOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");

  if (!origin) return true;

  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

function isJsonRequest(request: NextRequest) {
  return (
    request.headers
      .get("content-type")
      ?.includes("application/json") ?? false
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function createSlug(value: string) {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

type BlogInputResult =
  | {
      error: string;
    }
  | {
      data: {
        title: string;
        slug: string;
        excerpt: string | null;
        metaDescription: string | null;
        content: string;
        coverImage: string | null;
        status: BlogPostStatus;
        publishedAt: Date | null;
      };
    };

function validateBlogInput(
  data: Record<string, unknown>,
): BlogInputResult {
  if (
    typeof data.title !== "string" ||
    !data.title.trim() ||
    data.title.trim().length > 200
  ) {
    return {
      error: "Blog başlığı zorunludur ve 200 karakteri aşamaz.",
    };
  }

  if (
    typeof data.content !== "string" ||
    !data.content.trim()
  ) {
    return {
      error: "Blog içeriği zorunludur.",
    };
  }

  if (data.content.length > 200000) {
    return {
      error: "Blog içeriği çok uzun.",
    };
  }

  if (
    data.excerpt !== undefined &&
    data.excerpt !== null &&
    typeof data.excerpt !== "string"
  ) {
    return {
      error: "Kısa açıklama geçersiz.",
    };
  }

  if (
    data.metaDescription !== undefined &&
    data.metaDescription !== null &&
    typeof data.metaDescription !== "string"
  ) {
    return {
      error: "SEO meta açıklaması geçersiz.",
    };
  }

  if (
    data.coverImage !== undefined &&
    data.coverImage !== null &&
    typeof data.coverImage !== "string"
  ) {
    return {
      error: "Kapak görseli geçersiz.",
    };
  }

  if (
    data.slug !== undefined &&
    typeof data.slug !== "string"
  ) {
    return {
      error: "URL adresi geçersiz.",
    };
  }

  const title = data.title.trim();

  const requestedSlug =
    typeof data.slug === "string" && data.slug.trim()
      ? data.slug.trim()
      : title;

  const slug = createSlug(requestedSlug);

  if (!slug) {
    return {
      error: "Geçerli bir URL adresi oluşturulamadı.",
    };
  }

  const excerpt =
    typeof data.excerpt === "string"
      ? data.excerpt.trim()
      : "";

  const metaDescription =
    typeof data.metaDescription === "string"
      ? data.metaDescription.trim()
      : "";

  const coverImage =
    typeof data.coverImage === "string"
      ? data.coverImage.trim()
      : "";

  if (excerpt.length > 500) {
    return {
      error: "Kısa açıklama en fazla 500 karakter olabilir.",
    };
  }

  if (metaDescription.length > 160) {
    return {
      error: "SEO meta açıklaması en fazla 160 karakter olabilir.",
    };
  }

  if (coverImage.length > 2000) {
    return {
      error: "Kapak görseli adresi çok uzun.",
    };
  }

  if (coverImage) {
    try {
      const parsed = new URL(
        coverImage,
        "http://localhost",
      );

      const isRelative =
        coverImage.startsWith("/") &&
        !coverImage.startsWith("//");

      if (
        !isRelative &&
        !["http:", "https:"].includes(parsed.protocol)
      ) {
        return {
          error: "Kapak görseli adresi geçersiz.",
        };
      }
    } catch {
      return {
        error: "Kapak görseli adresi geçersiz.",
      };
    }
  }

  const status =
    data.status === undefined
      ? "DRAFT"
      : data.status;

  if (
    status !== "DRAFT" &&
    status !== "PUBLISHED"
  ) {
    return {
      error: "Yayın durumu geçersiz.",
    };
  }

  const publishedAt =
    status === "PUBLISHED"
      ? new Date()
      : null;

  return {
    data: {
      title,
      slug,
      excerpt: excerpt || null,
      metaDescription: metaDescription || null,
      content: data.content.trim(),
      coverImage: coverImage || null,
      status: status as BlogPostStatus,
      publishedAt,
    },
  };
}

/** Yönetim paneli blog yazılarını listeler. */
export async function GET(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse(
      "Oturum açmanız gerekiyor.",
      401,
    );
  }

  if (!(await hasAdminPermission(session, "blog.view"))) {
    return errorResponse(
      "Bu işlem için yetkiniz yok.",
      403,
    );
  }

  const q = request.nextUrl.searchParams
    .get("q")
    ?.trim()
    .slice(0, 100);

  const status = request.nextUrl.searchParams.get("status");

  try {
    const posts = await prisma.blogPost.findMany({
      where: {
        ...(q
          ? {
              OR: [
                {
                  title: {
                    contains: q,
                    mode: "insensitive",
                  },
                },
                {
                  excerpt: {
                    contains: q,
                    mode: "insensitive",
                  },
                },
                {
                  content: {
                    contains: q,
                    mode: "insensitive",
                  },
                },
              ],
            }
          : {}),
        ...(status === "DRAFT" || status === "PUBLISHED"
          ? { status }
          : {}),
      },
      orderBy: [
        {
          updatedAt: "desc",
        },
      ],
    });

    return NextResponse.json({
      success: true,
      posts,
    });
  } catch (error) {
    console.error(
      "Admin blog list failed:",
      error,
    );

    return errorResponse(
      "Blog yazıları yüklenemedi.",
      500,
    );
  }
}

/** Yeni blog yazısı oluşturur. */
export async function POST(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse(
      "Oturum açmanız gerekiyor.",
      401,
    );
  }

  if (!(await hasAdminPermission(session, "blog.create"))) {
    return errorResponse(
      "Blog yazısı oluşturmak için yönetici yetkisi gerekiyor.",
      403,
    );
  }

  if (!hasAllowedOrigin(request)) {
    return errorResponse(
      "Geçersiz istek kaynağı.",
      403,
    );
  }

  if (!isJsonRequest(request)) {
    return errorResponse(
      "İstek biçimi desteklenmiyor.",
      415,
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return errorResponse(
      "Geçersiz JSON içeriği.",
      400,
    );
  }

  if (!isRecord(body)) {
    return errorResponse(
      "Geçersiz istek.",
      400,
    );
  }

  const validated = validateBlogInput(body);

  if ("error" in validated) {
    return errorResponse(
      validated.error,
      400,
    );
  }

  try {
    const existing = await prisma.blogPost.findUnique({
      where: {
        slug: validated.data.slug,
      },
      select: {
        id: true,
      },
    });

    if (existing) {
      return errorResponse(
        "Bu URL adresi zaten kullanılıyor.",
        409,
      );
    }

    const post = await prisma.blogPost.create({
      data: validated.data,
    });

    return NextResponse.json(
      {
        success: true,
        post,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error(
      "Admin blog create failed:",
      error,
    );

    return errorResponse(
      "Blog yazısı oluşturulamadı.",
      500,
    );
  }
}

