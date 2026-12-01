
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import {
  getGeminiClient,
  GEMINI_MODEL,
} from "@/lib/gemini";
import { hasAdminPermission } from "@/lib/admin-permissions";

const requestCounts = new Map<
  string,
  { count: number; resetAt: number }
>();

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");

  if (!origin) return false;

  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

function checkRateLimit(adminId: string) {
  const now = Date.now();
  const windowMs = 60_000;
  const limit = 5;

  const current = requestCounts.get(adminId);

  if (!current || current.resetAt <= now) {
    requestCounts.set(adminId, {
      count: 1,
      resetAt: now + windowMs,
    });

    return true;
  }

  if (current.count >= limit) return false;

  current.count += 1;
  return true;
}

type GeneratedBlog = {
  title: string;
  excerpt: string;
  content: string;
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
};

function validateGeneratedBlog(
  value: unknown,
): value is GeneratedBlog {
  if (!value || typeof value !== "object") {
    return false;
  }

  const blog = value as Record<string, unknown>;

  return (
    typeof blog.title === "string" &&
    typeof blog.excerpt === "string" &&
    typeof blog.content === "string" &&
    typeof blog.seoTitle === "string" &&
    typeof blog.metaDescription === "string" &&
    Array.isArray(blog.keywords) &&
    blog.keywords.every(
      (keyword) => typeof keyword === "string",
    )
  );
}

const systemInstruction = `
Sen Afyon Can Diyaliz için çalışan profesyonel bir sağlık içerik editörüsün.

Görevin Türkçe, özgün, anlaşılır, kurumsal ve SEO uyumlu blog yazıları hazırlamaktır.

İçerik kuralları:
- Okuyucuya güven veren, sade ve profesyonel bir dil kullan.
- Başlık ve alt başlıklarla okunabilir bir içerik hazırla.
- Anahtar kelimeleri doğal biçimde kullan.
- Anahtar kelime doldurma ve tekrardan kaçın.
- İçeriği bilgilendirici tut; reklam veya kesin sonuç vaadi verme.
- Tanı koyma, kişiye özel tedavi önerme veya ilaç önerme.
- Bilimsel dayanağı olmayan tıbbi iddialar üretme.
- Doğrulanmamış rakam, istatistik, başarı oranı veya tıbbi protokol uydurma.
- Kurumun sahip olmadığı hizmetleri, uzmanları, cihazları veya özellikleri varmış gibi anlatma.
- Gerektiğinde okuyucuyu kendi hekimiyle görüşmeye yönlendir.
- Sağlık içeriklerinin yayın öncesinde sağlık profesyoneli tarafından kontrol edilmesi gerektiğini belirt.
- HTML kullanma. Markdown başlıklarıyla düz metin oluştur.
- Yaklaşık 500-700 kelimelik kapsamlı ve bilgilendirici bir yazı hazırla.
- Gereksiz tekrar ve uzun girişlerden kaçın.
- Konuyu doğrudan ele al ve okunabilir alt başlıklar kullan.
- SEO başlığı kısa, anlaşılır ve konuyla doğrudan ilgili olsun.
- Meta description doğal Türkçe ile yazılsın, ana konuyu özetlesin ve en fazla 160 karakter olsun.
- Meta description içinde gereksiz anahtar kelime tekrarı yapma.

Yalnızca geçerli JSON döndür. Şu alanları kullan:
{
  "title": "Blog başlığı",
  "excerpt": "En fazla 500 karakterlik kısa açıklama",
  "content": "Blog yazısının tamamı",
  "seoTitle": "SEO başlığı",
  "metaDescription": "En fazla 160 karakterlik SEO meta açıklaması",
  "keywords": ["anahtar kelime 1", "anahtar kelime 2"]
}
`;

export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession();

    if (!session) {
      return NextResponse.json(
        { success: false, error: "Oturum bulunamadı." },
        { status: 401 },
      );
    }

    if (!(await hasAdminPermission(session, "blog.generate"))) {
      return NextResponse.json(
        {
          success: false,
          error: "Bu işlem için yetkiniz bulunmuyor.",
        },
        { status: 403 },
      );
    }

    if (!isSameOrigin(request)) {
      return NextResponse.json(
        {
          success: false,
          error: "Geçersiz istek kaynağı.",
        },
        { status: 403 },
      );
    }

    if (
      !request.headers
        .get("content-type")
        ?.includes("application/json")
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "JSON istek bekleniyor.",
        },
        { status: 415 },
      );
    }

    if (!checkRateLimit(session.adminId)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Çok sık içerik oluşturuyorsunuz. Bir dakika sonra tekrar deneyin.",
        },
        { status: 429 },
      );
    }

    const body = await request.json().catch(() => null);

    const topic =
      typeof body?.topic === "string"
        ? body.topic.trim()
        : "";

    if (
      !topic ||
      topic.length < 5 ||
      topic.length > 200
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Blog konusu 5 ile 200 karakter arasında olmalıdır.",
        },
        { status: 400 },
      );
    }

    const client = getGeminiClient();

    const response = await client.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Şu konuda Afyon Can Diyaliz için blog yazısı oluştur: ${topic}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    const rawContent = response.text;

    if (!rawContent) {
      throw new Error(
        "Gemini boş yanıt döndürdü.",
      );
    }

    let generated: unknown;

    try {
      generated = JSON.parse(rawContent);
    } catch {
      throw new Error(
        "Gemini yanıtı geçerli JSON formatında değil.",
      );
    }

    if (!validateGeneratedBlog(generated)) {
      throw new Error(
        "Gemini beklenen içerik formatını oluşturamadı.",
      );
    }

    if (
      generated.title.length > 200 ||
      generated.excerpt.length > 500 ||
      generated.content.length > 200000 ||
      generated.seoTitle.length > 200 ||
      generated.metaDescription.trim().length > 160 ||
      generated.keywords.length > 30
    ) {
      throw new Error(
        "Oluşturulan içerik izin verilen uzunluğu aşıyor. Meta açıklaması en fazla 160 karakter olmalıdır.",
      );
    }

    generated.metaDescription =
      generated.metaDescription.trim();

    return NextResponse.json({
      success: true,
      blog: generated,
    });
  } catch (error: unknown) {
    console.error("[GEMINI BLOG GENERATION ERROR]", error);

    const details =
      error instanceof Error
        ? error.message
        : String(error);

    console.error("[GEMINI ERROR DETAILS]", details);

    return NextResponse.json(
      {
        success: false,
        error: details,
      },
      { status: 500 },
    );
  }
}
