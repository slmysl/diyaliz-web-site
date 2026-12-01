
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const images = await prisma.galleryImage.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        description: true,
        imageUrl: true,
        altText: true,
      },
    });

    return NextResponse.json(
      { success: true, images },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    console.error("Public gallery list failed:", error);

    return NextResponse.json(
      { success: false, error: "Galeri şu anda yüklenemiyor." },
      { status: 500 },
    );
  }
}
