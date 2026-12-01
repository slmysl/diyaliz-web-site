import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, Stethoscope } from "lucide-react";
import { createPageMetadata } from "@/lib/site-seo";

export const metadata = createPageMetadata({
  title: "Hakkımızda | Afyon Can Diyaliz",
  description: "Afyoncan Diyaliz Hizmetleri Anonim Şirketi ve Özel Afyoncan Diyaliz Merkezi hakkında bilgi alın.",
  path: "/hakkimizda",
});

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white text-slate-800">
      <section className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-white px-5 py-12 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="İçerik yolu" className="text-sm text-slate-500"><Link href="/" className="hover:text-[#0a3a82]">Ana Sayfa</Link><span className="mx-2">/</span><span>Kurumsal</span></nav>
          <div className="mt-6 max-w-3xl">
            <span className="inline-flex rounded-full border border-blue-100 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#1e70b8]">Afyon Can Diyaliz</span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0a2a5e] sm:text-4xl">Hakkımızda</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">Diyaliz alanındaki deneyimimiz ve sağlık ekibimizle hastalarımıza hizmet veriyoruz.</p>
          </div>
        </div>
      </section>

      <section className="px-5 py-12 sm:py-16 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#1e70b8]">Kuruluşumuz</p>
            <h2 className="mt-3 text-2xl font-bold leading-tight text-[#0a2a5e] sm:text-3xl">Afyonkarahisar’da 2005 yılından bugüne</h2>
            <p className="mt-5 text-base leading-8 text-slate-700"><strong>Afyoncan Diyaliz Hizmetleri Anonim Şirketi</strong>’nin kuruluşu olan <strong>ÖZEL AFYONCAN DİYALİZ MERKEZİ</strong>, 2005 yılından bugüne Selçuklu Mahallesi Atatürk Caddesi No: 54/A Merkez/AFYONKARAHİSAR adresinde faaliyet göstermektedir.</p>
            <div className="mt-7 grid gap-5 border-y border-slate-200 py-5 sm:grid-cols-2">
              <div><p className="text-3xl font-bold tabular-nums text-[#0a2a5e]">2005</p><p className="mt-1 text-sm text-slate-600">yılından bugüne hizmet</p></div>
              <div className="flex items-start gap-3 border-t border-slate-200 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#1e70b8]" /><p className="text-sm leading-6 text-slate-600">Selçuklu Mahallesi, Atatürk Caddesi No: 54/A<br />Merkez / Afyonkarahisar</p></div>
            </div>
          </div>
          <div className="relative min-h-[300px] overflow-hidden rounded-xl bg-slate-100 sm:min-h-[420px]">
            <Image src="/images/bina.jpg" alt="Özel Afyoncan Diyaliz Merkezi binası" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071d35]/85 to-transparent px-6 pb-6 pt-20 text-white"><p className="font-semibold">Özel Afyoncan Diyaliz Merkezi</p><p className="mt-1 text-sm text-blue-50">Afyonkarahisar’da sağlığınız için yanınızdayız.</p></div>
            <div className="absolute left-5 top-5 rounded-lg bg-white p-3 text-[#0a3a82] shadow-md"><Stethoscope className="h-6 w-6" /></div>
          </div>
        </div>
      </section>

      <section className="bg-[#f3f7fb] px-5 py-12 sm:py-16 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#1e70b8]">Hizmet anlayışımız</p><h2 className="mt-3 text-2xl font-bold text-[#0a2a5e] sm:text-3xl">Deneyimli ekibimiz ve teknolojik donanımımız</h2><p className="mt-5 text-base leading-8 text-slate-700">Diyaliz alanında deneyimli uzman hekim ve hemşire kadromuzla, en son teknolojik cihazlarımızı kullanarak hastalarımıza hizmet vermekteyiz.</p></div>
          <article className="border-l-4 border-[#1e70b8] bg-white p-6 shadow-sm sm:p-8"><h3 className="text-xl font-bold text-[#0a2a5e]">Diyaliz cihazlarımız</h3><p className="mt-3 text-base leading-7 text-slate-600">Diyaliz merkezimizde 30+1 yedek Fresenius 4008 S marka hemodiyaliz cihazı ve Fresenius marka su sistemi kullanılmaktadır.</p><div className="mt-5 flex flex-wrap gap-2 text-sm font-medium text-slate-700"><span className="rounded bg-blue-50 px-3 py-2">30+1 yedek cihaz</span><span className="rounded bg-blue-50 px-3 py-2">Fresenius 4008 S</span><span className="rounded bg-blue-50 px-3 py-2">Fresenius su sistemi</span></div></article>
        </div>
      </section>

      <section className="px-5 py-10 sm:py-12 lg:px-8"><div className="mx-auto flex max-w-7xl flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-[#1e70b8]">Afyon Can Diyaliz</p><h2 className="mt-1 text-xl font-bold text-[#0a2a5e]">Sağlığınız için yanınızdayız.</h2></div><Link href="/randevu-al" className="inline-flex min-h-11 items-center gap-2 self-start rounded bg-[#0a3a82] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#082d64]">Randevu Talep Edin <ArrowRight className="h-4 w-4" /></Link></div></section>
    </main>
  );
}
