
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { prisma } from "@/lib/prisma";
import { hasAdminPermission } from "@/lib/admin-permissions";
import {
  canDeleteGalleryAsset,
  removeStagedGalleryUpload,
  restoreStagedGalleryUpload,
  stageGalleryUpload,
  type StagedGalleryUpload,
} from "@/lib/gallery-file-cleanup";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateInput(data: Record<string, unknown>) {
  if (
    typeof data.title !== "string" ||
    !data.title.trim() ||
    data.title.trim().length > 200
  ) {
    return { error: "Görsel başlığı zorunludur ve 200 karakteri aşamaz." };
  }

  if (
    typeof data.imageUrl !== "string" ||
    !data.imageUrl.startsWith("/uploads/gallery/") ||
    data.imageUrl.includes("..") ||
    data.imageUrl.includes("\\")
  ) {
    return { error: "Görsel adresi geçersiz." };
  }

  const description =
    typeof data.description === "string" ? data.description.trim() : "";

  const altText =
    typeof data.altText === "string" ? data.altText.trim() : "";

  const sortOrder = Number(data.sortOrder ?? 0);

  if (description.length > 500 || altText.length > 250) {
    return { error: "Açıklama veya alternatif metin çok uzun." };
  }

  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
    return { error: "Sıralama değeri geçersiz." };
  }

  if (typeof data.isPublished !== "boolean") {
    return { error: "Yayın durumu geçersiz." };
  }

  return {
    data: {
      title: data.title.trim(),
      imageUrl: data.imageUrl,
      description: description || null,
      altText: altText || null,
      sortOrder,
      isPublished: data.isPublished,
    },
  };
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const session = await getAdminSession();

  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);

  if (!(await hasAdminPermission(session, "gallery.edit"))) {
    return errorResponse("Bu işlem için yönetici yetkisi gerekiyor.", 403);
  }

  if (!hasAllowedOrigin(request)) {
    return errorResponse("Geçersiz istek kaynağı.", 403);
  }

  if (!request.headers.get("content-type")?.includes("application/json")) {
    return errorResponse("İstek biçimi desteklenmiyor.", 415);
  }

  const { id } = await context.params;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return errorResponse("Geçersiz JSON içeriği.", 400);
  }

  if (!isRecord(body)) return errorResponse("Geçersiz istek.", 400);

  const validated = validateInput(body);

    if ("error" in validated && typeof validated.error === "string") {
    return errorResponse(validated.error, 400);
    }

  try {
    const existing = await prisma.galleryImage.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) return errorResponse("Görsel bulunamadı.", 404);

    const image = await prisma.galleryImage.update({
      where: { id },
      data: validated.data,
    });

    return NextResponse.json({ success: true, image });
  } catch (error) {
    console.error("Gallery update failed:", error);
    return errorResponse("Görsel güncellenemedi.", 500);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const session = await getAdminSession();

  if (!session) return errorResponse("Oturum açmanız gerekiyor.", 401);

  if (!(await hasAdminPermission(session, "gallery.delete"))) {
    return errorResponse("Bu işlem için yönetici yetkisi gerekiyor.", 403);
  }

  if (!hasAllowedOrigin(request)) {
    return errorResponse("Geçersiz istek kaynağı.", 403);
  }

  const { id } = await context.params;

  let stagedFile: StagedGalleryUpload | null = null;
  try {
    const image = await prisma.$transaction(async (tx) => {
      const existing = await tx.galleryImage.findUnique({ where: { id } });
      if (!existing) return null;

      const [gallery, doctors, blogPosts, faq] = await Promise.all([
        tx.galleryImage.count({ where: { id: { not: id }, imageUrl: existing.imageUrl } }),
        tx.doctor.count({ where: { imageUrl: existing.imageUrl } }),
        tx.blogPost.count({ where: { OR: [{ coverImage: existing.imageUrl }, { content: { contains: existing.imageUrl } }] } }),
        tx.fAQ.count({ where: { answer: { contains: existing.imageUrl } } }),
      ]);

      if (canDeleteGalleryAsset({ gallery, doctors, blogPosts, faq })) {
        stagedFile = await stageGalleryUpload(existing.imageUrl);
      }

      await tx.galleryImage.delete({ where: { id } });
      return existing;
    }, { isolationLevel: "Serializable" });

    if (!image) return errorResponse("Görsel bulunamadı.", 404);

    if (stagedFile) {
      try {
        await removeStagedGalleryUpload(stagedFile);
      } catch (fileError) {
        try {
          await restoreStagedGalleryUpload(stagedFile);
          await prisma.galleryImage.create({ data: image });
        } catch (compensationError) {
          console.error("Gallery delete compensation failed:", compensationError);
          return errorResponse("Dosya silinemedi ve kayıt geri yüklenemedi. Lütfen sistem yöneticisiyle iletişime geçin.", 500);
        }
        console.error("Gallery file delete failed; database record restored:", fileError);
        return errorResponse("Fotoğraf dosyası silinemedi. Galeri kaydı korundu.", 500);
      }
    }

    return NextResponse.json({ success: true, message: "Galeri kaydı silindi. Kullanılmayan fiziksel dosya temizlendi." });
  } catch (error) {
    if (stagedFile) {
      try {
        await restoreStagedGalleryUpload(stagedFile);
      } catch (restoreError) {
        console.error("Gallery staged file restore failed:", restoreError);
      }
    }
    console.error("Gallery delete failed:", error);
    return errorResponse("Görsel silinemedi.", 500);
  }
}
