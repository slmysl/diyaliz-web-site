
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { getAdminSession } from "@/lib/admin-session";
import { hasAdminPermission } from "@/lib/admin-permissions";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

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

/** Blog kapak görselini güvenli şekilde yükler ve WebP formatına dönüştürür. */
export async function POST(request: NextRequest) {
  const session = await getAdminSession();

  if (!session) {
    return errorResponse(
      "Oturum açmanız gerekiyor.",
      401,
    );
  }

  if (!(await hasAdminPermission(session, "blog.upload"))) {
    return errorResponse(
      "Blog görseli yüklemek için yönetici yetkisi gerekiyor.",
      403,
    );
  }

  if (!hasAllowedOrigin(request)) {
    return errorResponse(
      "Geçersiz istek kaynağı.",
      403,
    );
  }

  if (
    !request.headers
      .get("content-type")
      ?.includes("multipart/form-data")
  ) {
    return errorResponse(
      "Dosya yükleme biçimi desteklenmiyor.",
      415,
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return errorResponse(
        "Lütfen bir kapak görseli seçin.",
        400,
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return errorResponse(
        "Görsel boş olamaz ve en fazla 5 MB olabilir.",
        400,
      );
    }

    const input = Buffer.from(await file.arrayBuffer());

    // Dosyanın gerçek formatını kontrol et.
    const detected = await sharp(input, {
      limitInputPixels: 25_000_000,
      failOn: "error",
    }).metadata();

    if (
      !["jpeg", "png", "webp"].includes(
        detected.format ?? "",
      )
    ) {
      return errorResponse(
        "Yalnızca JPEG, PNG veya WebP görselleri yüklenebilir.",
        400,
      );
    }

    if (!detected.width || !detected.height) {
      return errorResponse(
        "Görsel dosyası okunamadı.",
        400,
      );
    }

    // Görseli optimize ederek WebP formatına dönüştür.
    const output = await sharp(input, {
      limitInputPixels: 25_000_000,
      failOn: "error",
    })
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({
        quality: 82,
        effort: 4,
      })
      .toBuffer();

    const uploadDirectory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "blog",
    );

    await mkdir(uploadDirectory, {
      recursive: true,
    });

    const filename = `${randomUUID()}.webp`;

    await writeFile(
      path.join(uploadDirectory, filename),
      output,
      {
        flag: "wx",
      },
    );

    return NextResponse.json({
      success: true,
      imageUrl: `/uploads/blog/${filename}`,
    });
  } catch (error) {
    console.error(
      "Blog cover upload failed:",
      error,
    );

    return errorResponse(
      "Blog görseli dönüştürülemedi veya kaydedilemedi.",
      500,
    );
  }
}
