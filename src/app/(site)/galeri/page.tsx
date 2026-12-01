import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Image as ImageIcon } from "lucide-react";
import { getPublishedGallery as loadPublishedGallery } from "@/lib/server-data";
import GalleryGrid from "./GalleryGrid";
import { createPageMetadata } from "@/lib/site-seo";

export const instant = false;

export const metadata = createPageMetadata({
  title: "Galerimiz | Afyon Can Diyaliz",
  description: "Afyon Can Diyaliz merkezinden yayımlanmış fotoğrafları görüntüleyin.",
  path: "/galeri",
});

async function getPublishedGallery() {
  try {
    const images = await loadPublishedGallery();
    return { images, hasError: false };
  } catch (error) {
    unstable_rethrow(error);
    console.error("Public gallery page failed:", error);
    return { images: [], hasError: true };
  }
}

export default async function GalleryPage() {
  const { images, hasError } = await getPublishedGallery();

  return (
    <main className="min-h-screen bg-white text-slate-800">
      <section className="border-b border-blue-100 bg-gradient-to-r from-blue-50 via-white to-white px-5 py-12 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="İçerik yolu" className="text-xs font-medium text-slate-500">
            <Link href="/" className="transition hover:text-[#1e7fd0]">Ana Sayfa</Link>
            <span className="mx-2 text-slate-300">/</span>
            <span className="text-[#0a3a82]">Galerimiz</span>
          </nav>
          <div className="mt-4 max-w-3xl">
              <span className="inline-flex rounded-full border border-blue-100 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#1e70b8]">Merkezimizden kareler</span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0a2a5e] sm:text-4xl">Galerimiz</h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                Merkezimizden yayımlanan fotoğrafları inceleyebilir, görselleri büyük boyutta görüntüleyebilirsiniz.
              </p>
          </div>
        </div>
      </section>

      <section className="px-5 py-12 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1e7fd0]">Yayınlanan fotoğraflar</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-3xl">Merkezimizden görüntüler</h2>
          </div>

          {hasError ? (
            <div role="status" className="border-y border-amber-200 py-7">
              <p className="text-base font-bold text-[#0a2a5e]">Galeri şu anda görüntülenemiyor.</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">Lütfen daha sonra tekrar deneyin.</p>
            </div>
          ) : images.length > 0 ? (
            <GalleryGrid images={images} />
          ) : (
            <div className="border-y border-slate-200 py-9 text-center sm:py-11">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-[#1e70b8]">
                <ImageIcon aria-hidden="true" className="h-6 w-6" strokeWidth={1.5} />
              </span>
              <h3 className="mt-5 text-xl font-extrabold text-[#0a2a5e] sm:text-2xl">Galerimiz hazırlanıyor</h3>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                Yayımlanan merkez fotoğrafları burada görüntülenecektir.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="bg-[#0a2a5e] px-5 py-10 text-white sm:py-12 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-xl font-bold">Merkezimiz hakkında bilgi alın</h2><p className="mt-1 text-sm text-blue-100">Randevu talebinizi iletin, ekibimiz sizinle iletişime geçsin.</p></div>
          <Link href="/randevu-al" className="inline-flex min-h-11 w-fit items-center rounded bg-white px-5 py-3 text-sm font-semibold text-[#0a3a82] transition hover:bg-blue-50">Randevu Al</Link>
        </div>
      </section>

    </main>
  );
}
