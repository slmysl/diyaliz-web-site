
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

type PatchData = {
  title?: string;
  slug?: string;
  excerpt?: string | null;
  metaDescription?: string | null;
  content?: string;
  coverImage?: string | null;
  status?: BlogPostStatus;
  publishedAt?: Date | null;
};

function validatePatch(
  data: Record<string, unknown>,
): { error: string } | { data: PatchData } {
  const result: PatchData = {};

  if (Object.keys(data).length === 0) {
    return {
      error: "Güncellenecek alan bulunamadı.",
    };
  }

  if (data.title !== undefined) {
    if (
      typeof data.title !== "string" ||
      !data.title.trim() ||
      data.title.trim().length > 200
    ) {
      return {
        error: "Blog başlığı zorunludur ve 200 karakteri aşamaz.",
      };
    }

    result.title = data.title.trim();
  }

  if (data.slug !== undefined) {
    if (typeof data.slug !== "string") {
      return {
        error: "URL adresi geçersiz.",
      };
    }

    const slug = createSlug(data.slug.trim());

    if (!slug) {
      return {
        error: "Geçerli bir URL adresi oluşturulamadı.",
      };
    }

    result.slug = slug;
  }

  if (data.excerpt !== undefined) {
    if (
      data.excerpt !== null &&
      typeof data.excerpt !== "string"
    ) {
      return {
        error: "Kısa açıklama geçersiz.",
      };
    }

    const excerpt =
      typeof data.excerpt === "string"
        ? data.excerpt.trim()
        : "";

    if (excerpt.length > 500) {
      return {
        error: "Kısa açıklama en fazla 500 karakter olabilir.",
      };
    }

    result.excerpt = excerpt || null;
  }

  if (data.metaDescription !== undefined) {
    if (
      data.metaDescription !== null &&
      typeof data.metaDescription !== "string"
    ) {
      return {
        error: "SEO meta açıklaması geçersiz.",
      };
    }

    const metaDescription =
      typeof data.metaDescription === "string"
        ? data.metaDescription.trim()
        : "";

    if (metaDescription.length > 160) {
      return {
        error: "SEO meta açıklaması en fazla 160 karakter olabilir.",
      };
    }

    result.metaDescription = metaDescription || null;
  }

  if (data.content !== undefined) {
    if (
      typeof data.content !== "string" ||
      !data.content.trim()
    ) {
      return {
        error: "Blog içeriği boş bırakılamaz.",
      };
    }

    if (data.content.length > 200000) {
      return {
        error: "Blog içeriği çok uzun.",
      };
    }

    result.content = data.content.trim();
  }

  if (data.coverImage !== undefined) {
    if (
      data.coverImage !== null &&
      typeof data.coverImage !== "string"
    ) {
      return {
        error: "Kapak görseli geçersiz.",
      };
    }

    const coverImage =
      typeof data.coverImage === "string"
        ? data.coverImage.trim()
        : "";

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

    result.coverImage = coverImage || null;
  }

  if (data.status !== undefined) {
    if (
      data.status !== "DRAFT" &&
      data.status !== "PUBLISHED"
    ) {
      return {
        error: "Yayın durumu geçersiz.",
      };
    }

    result.status = data.status as BlogPostStatus;
  }

  return {
    data: result,
  };
}

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** Blog yazısını günceller. */
export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse(
      "Oturum açmanız gerekiyor.",
      401,
    );
  }

  if (!(await hasAdminPermission(session, "blog.edit"))) {
    return errorResponse(
      "Blog yazısı düzenlemek için yönetici yetkisi gerekiyor.",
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

  const { id } = await context.params;

  if (!id || id.length > 100) {
    return errorResponse(
      "Geçerli bir blog yazısı seçin.",
      400,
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

  const validated = validatePatch(body);

  if ("error" in validated) {
    return errorResponse(
      validated.error,
      400,
    );
  }

  try {
    const existing = await prisma.blogPost.findUnique({
      where: { id },
    });

    if (!existing) {
      return errorResponse(
        "Blog yazısı bulunamadı.",
        404,
      );
    }

    if (validated.data.slug) {
      const duplicate = await prisma.blogPost.findFirst({
        where: {
          slug: validated.data.slug,
          NOT: { id },
        },
        select: { id: true },
      });

      if (duplicate) {
        return errorResponse(
          "Bu URL adresi başka bir blog yazısında kullanılıyor.",
          409,
        );
      }
    }

    const nextStatus =
      validated.data.status ?? existing.status;

    if (
      validated.data.status !== undefined &&
      validated.data.status !== existing.status &&
      !(await hasAdminPermission(session, "blog.publish"))
    ) {
      return errorResponse("Blog yazısını yayınlama yetkiniz yok.", 403);
    }

    const publishedAt =
      nextStatus === "PUBLISHED"
        ? existing.status === "PUBLISHED"
          ? existing.publishedAt ?? new Date()
          : new Date()
        : null;

    const post = await prisma.blogPost.update({
      where: { id },
      data: {
        ...validated.data,
        publishedAt,
      },
    });

    return NextResponse.json({
      success: true,
      post,
    });
  } catch (error) {
    console.error(
      "Admin blog update failed:",
      error,
    );

    return errorResponse(
      "Blog yazısı güncellenemedi.",
      500,
    );
  }
}

/** Blog yazısını siler. Bu işlem geri alınamaz. */
export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse(
      "Oturum açmanız gerekiyor.",
      401,
    );
  }

  if (!(await hasAdminPermission(session, "blog.delete"))) {
    return errorResponse(
      "Blog yazısı silmek için yönetici yetkisi gerekiyor.",
      403,
    );
  }

  if (!hasAllowedOrigin(request)) {
    return errorResponse(
      "Geçersiz istek kaynağı.",
      403,
    );
  }

  const { id } = await context.params;

  if (!id || id.length > 100) {
    return errorResponse(
      "Geçerli bir blog yazısı seçin.",
      400,
    );
  }

  try {
    const existing = await prisma.blogPost.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return errorResponse(
        "Blog yazısı bulunamadı.",
        404,
      );
    }

    await prisma.blogPost.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      id,
    });
  } catch (error) {
    console.error(
      "Admin blog delete failed:",
      error,
    );

    return errorResponse(
      "Blog yazısı silinemedi.",
      500,
    );
  }
}
