
import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { getPublishedFaqs } from "@/lib/server-data";
import FAQAccordion from "./FAQAccordion";
import { createPageMetadata, serializeJsonLd } from "@/lib/site-seo";

export const instant = false;

export const metadata: Metadata = createPageMetadata({
  title: "Sıkça Sorulan Sorular | Afyon Can Diyaliz",
  description: "Diyaliz tedavisi, merkezimiz ve hizmetlerimiz hakkında sıkça sorulan soruların yanıtlarını inceleyin.",
  path: "/sikca-sorulan-sorular",
});

export default async function FAQPage() {
  let faqs: {
    id: string;
    question: string;
    answer: string;
  }[] = [];

  let hasError = false;

  try {
    faqs = await getPublishedFaqs();
  } catch (error) {
    unstable_rethrow(error);
    console.error("Public FAQ page failed:", error);
    hasError = true;
  }

  const faqJsonLd = !hasError && faqs.length > 0
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      }
    : null;

  return (
    <main className="min-h-screen bg-[#f5f9fc]">
      {faqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }} />}
      <section className="bg-[#0a3a82] px-5 py-12 text-white sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="İçerik yolu" className="text-xs font-medium text-blue-100">
            <Link href="/" className="transition-colors hover:text-white">Ana Sayfa</Link>
            <span className="mx-2 text-blue-300">/</span>
            <span className="text-white">Sıkça Sorulan Sorular</span>
          </nav>
          <div className="mt-4 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-200">Bilgilendirme</p>
            <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              Sıkça Sorulan Sorular
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-blue-50 sm:text-base">
              Diyaliz tedavisi ve merkezimiz hakkında merak
              ettiğiniz soruların yanıtlarını burada bulabilirsiniz.
              Sağlık yolculuğunuzda doğru bilgiye ulaşmanız için
              yanınızdayız.
            </p>
            <div className="mt-6 inline-flex items-center rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white">{faqs.length} yayımlanmış soru</div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12 sm:py-16 lg:px-8">
        <div className="mb-6 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1e70b8]">
            Merak ettikleriniz
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0a2a5e] sm:text-3xl">
            Yanıtlar
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Aşağıdaki başlıklara dokunarak yayımlanmış yanıtları görüntüleyebilirsiniz.
          </p>
        </div>

        {hasError ? (
          <div role="status" className="border-y border-amber-200 py-7 text-sm text-slate-600">
            <p className="font-semibold text-slate-800">
              Sorular şu anda yüklenemiyor.
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Lütfen daha sonra tekrar deneyiniz.
            </p>
          </div>
        ) : (
          <FAQAccordion faqs={faqs} />
        )}
      </section>

      <section className="bg-[#0a2a5e] px-5 py-10 text-white sm:py-12 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-white">Aradığınız yanıtı bulamadınız mı?</h2>
            <p className="mt-1 text-sm text-blue-100">Randevu talebinizi iletin; ekibimiz sizinle iletişime geçsin.</p>
          </div>
          <Link href="/randevu-al" className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded bg-white px-5 py-3 text-sm font-semibold text-[#0a3a82] transition-colors hover:bg-blue-50">
            Randevu talebi oluşturun <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
