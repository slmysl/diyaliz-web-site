import { ArrowUpRight, Building2, HeartPulse, MapPin } from "lucide-react";
import Link from "next/link";
import { createPageMetadata } from "@/lib/site-seo";

export const metadata = createPageMetadata({
  title: "Merkezlerimiz | Afyon Can Diyaliz",
  description: "Afyon Diyaliz ve Sandıklı Diyaliz merkezlerinin resmî web sitelerine ulaşın.",
  path: "/merkezlerimiz",
});

const centers = [
  {
    name: "Afyon Diyaliz",
    website: "https://www.afyondiyaliz.com/",
    location: "Afyonkarahisar",
    accent: "from-[#e8f3fc] via-[#f4f9fe] to-[#dcecf9]",
  },
  {
    name: "Sandıklı Diyaliz",
    website: "https://sandiklidiyaliz.com/",
    location: "Sandıklı",
    accent: "from-[#eaf6fc] via-[#f5fbff] to-[#e1f0fa]",
  },
];

export default function CentersPage() {
  return (
    <main className="min-h-screen bg-white text-slate-800">
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#f2f8fe] via-white to-[#eaf5fc] px-5 py-14 sm:py-17 lg:px-8 lg:py-20">
        <div aria-hidden="true" className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-sky-200/35 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <nav aria-label="İçerik yolu" className="text-sm font-medium text-slate-500">
            <Link href="/" className="transition hover:text-[#1e7fd0]">Ana Sayfa</Link>
            <span className="mx-2 text-slate-300">/</span>
            <span className="text-[#0a3a82]">Merkezlerimiz</span>
          </nav>
          <div className="mt-8 max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/85 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#1e7fd0] shadow-sm">
              <MapPin aria-hidden="true" className="h-4 w-4" />
              Merkez ağımız
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-5xl lg:text-6xl">
              Merkezlerimiz
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              Afyon Diyaliz ve Sandıklı Diyaliz merkezlerinin resmî web sitelerine bu sayfadan ulaşabilirsiniz.
            </p>
          </div>
        </div>
      </section>

      <section className="px-5 py-12 sm:py-16 lg:px-8 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-6 md:grid-cols-2 lg:gap-8">
          {centers.map((center) => (
            <article key={center.website} className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[2rem] border border-blue-100 bg-white shadow-sm shadow-blue-950/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10">
              <div className={`relative flex h-60 items-center justify-center overflow-hidden bg-gradient-to-br ${center.accent} sm:h-72`}>
                <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(30,127,208,0.12)_1px,transparent_0)] [background-size:22px_22px]" />
                <div aria-hidden="true" className="absolute -left-10 -top-12 h-52 w-52 rounded-full border border-white/80" />
                <div aria-hidden="true" className="absolute -bottom-28 -right-10 h-64 w-64 rounded-full border border-white/80" />
                <div className="relative flex h-32 w-32 items-center justify-center rounded-[2rem] border border-white/90 bg-white/80 text-[#0a3a82] shadow-xl shadow-blue-950/10 backdrop-blur transition duration-300 group-hover:scale-105 sm:h-36 sm:w-36">
                  <Building2 aria-hidden="true" className="h-16 w-16" strokeWidth={1.4} />
                  <span className="absolute -bottom-3 -right-3 flex h-12 w-12 items-center justify-center rounded-2xl border-4 border-white bg-[#0a3a82] text-white shadow-lg">
                    <HeartPulse aria-hidden="true" className="h-5 w-5" />
                  </span>
                </div>
                <span className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-3.5 py-2 text-xs font-semibold text-[#0a3a82] shadow-sm backdrop-blur sm:bottom-6 sm:left-6">
                  <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                  {center.location}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#1e7fd0]">Afyon Can Diyaliz</p>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-3xl">{center.name}</h2>
                <p className="mt-3 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                  Merkez hakkında bilgi almak için resmî web sitesini ziyaret edebilirsiniz.
                </p>
                <a
                  href={center.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-[#0a3a82] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1e7fd0] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200"
                >
                  Merkezi İncele
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
