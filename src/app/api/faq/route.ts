
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const faqs = await prisma.fAQ.findMany({
      where: {
        isPublished: true,
      },
      select: {
        id: true,
        question: true,
        answer: true,
      },
      orderBy: [
        { sortOrder: "asc" },
        { createdAt: "desc" },
      ],
    });

    return NextResponse.json(
      {
        success: true,
        faqs,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    console.error("Public FAQ list failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Sorular şu anda yüklenemiyor.",
      },
      { status: 500 },
    );
  }
}
