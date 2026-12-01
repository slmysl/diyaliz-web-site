import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Eye,
  Heart,
  HeartHandshake,
  Leaf,
  LockKeyhole,
  Scale,
  ShieldCheck,
  Target,
  UsersRound,
} from "lucide-react";
import { createPageMetadata } from "@/lib/site-seo";

export const metadata = createPageMetadata({
  title: "Misyon ve Vizyon | Afyon Can Diyaliz",
  description: "Afyon Can Diyaliz’in misyonunu, vizyonunu ve kurumsal değerlerini inceleyin.",
  path: "/misyon-vizyon",
});

const values = [
  { label: "Tıbbi Etik Kurallara Uygunluk", icon: Scale },
  { label: "İnsana Saygı", icon: Heart },
  { label: "Güvenilirlik", icon: ShieldCheck },
  { label: "Ekip Çalışması", icon: UsersRound },
  { label: "Çevreye Saygı", icon: Leaf },
  { label: "Empatik Yaklaşım", icon: HeartHandshake },
  { label: "Hakkaniyet", icon: BadgeCheck },
  { label: "Tarafsızlık", icon: Eye },
  { label: "Dürüstlük", icon: CheckCircle2 },
  { label: "Şeffaflık", icon: Activity },
  { label: "Bilgi Güvenliği", icon: LockKeyhole },
];

export default function MissionVisionPage() {
  return (
    <main className="min-h-screen bg-white text-slate-800">
      <section className="relative isolate min-h-[420px] overflow-hidden bg-[#eef6fd] sm:min-h-[460px] lg:min-h-[500px]">
        <div className="absolute inset-0 -z-20">
          <Image
            src="/images/hero.jpg"
            alt="Diyaliz merkezinde güven ve profesyonel sağlık hizmeti"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-white via-white/95 to-white/25" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-28 bg-gradient-to-t from-white/70 to-transparent" />

        <div className="mx-auto flex min-h-[420px] max-w-7xl flex-col justify-center px-5 py-14 sm:min-h-[460px] lg:min-h-[500px] lg:px-8">
          <nav aria-label="İçerik yolu" className="text-sm font-medium text-slate-500">
            <Link href="/" className="transition hover:text-[#1e7fd0]">Ana Sayfa</Link>
            <span className="mx-2 text-slate-300">/</span>
            <Link href="/hakkimizda" className="transition hover:text-[#1e7fd0]">Kurumsal</Link>
          </nav>
          <div className="mt-9 max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/90 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#1e7fd0] shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-cyan-500" />
              Kurumsal yaklaşımımız
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-5xl lg:text-6xl">
              Misyon ve Vizyon
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              Etik ilkeler, güven ve sürekli gelişim anlayışımızı misyonumuz ve vizyonumuzla ifade ediyoruz.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              {["Etik yaklaşım", "Güven", "Sürekli gelişim"].map((item) => (
                <span key={item} className="rounded-full border border-blue-100 bg-white/85 px-4 py-2 text-xs font-semibold text-[#0a3a82] shadow-sm backdrop-blur">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 py-14 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-9 flex items-end justify-between gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1e7fd0]">Yönümüz ve odağımız</p>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-3xl">Sağlık hizmetine yaklaşımımız</h2>
            </div>
            <span className="hidden h-px max-w-xs flex-1 bg-gradient-to-r from-blue-200 to-transparent md:block" />
          </div>

          <div className="grid gap-5 lg:grid-cols-2 lg:gap-7">
            <article className="group relative isolate flex h-full flex-col overflow-hidden rounded-[2rem] border border-blue-100 bg-gradient-to-br from-[#f2f8fe] via-white to-[#f7fbff] p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10 sm:p-9 lg:p-10">
              <span aria-hidden="true" className="absolute -right-5 -top-12 -z-10 text-[12rem] font-black leading-none text-[#0a3a82]/[0.04] transition duration-300 group-hover:text-[#0a3a82]/[0.07]">M</span>
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#0a3a82] shadow-md shadow-blue-900/5 ring-1 ring-blue-100 transition duration-300 group-hover:scale-105">
                  <Target className="h-8 w-8" />
                </span>
                <span className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-extrabold tracking-[0.16em] text-blue-300">01 / M</span>
              </div>
              <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-[#1e7fd0]">Etik ve hasta odaklı yaklaşım</p>
              <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-3xl">Misyonumuz</h3>
              <div className="mt-5 space-y-3 text-base leading-8 text-slate-700 sm:text-lg">
                <p>
                  Hastalarımızın yaşam kalitesini yükseltmek amacıyla, etik ilkelerden asla ödün vermeden seçkin kadrosu ile bilimsel ve teknolojik gelişmeleri takip eden,
                </p>
                <p>
                  başka sağlık kuruluşlarından hizmet almalarına gerek duymayacakları, güvenilir, hasta – hasta yakını ve çalışan memnuniyeti odaklı sağlıklı yaşam ortakları olmak.
                </p>
              </div>
              <div className="mt-auto pt-8">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0a3a82]">
                  <ShieldCheck className="h-4 w-4 text-[#1e7fd0]" />
                  Etik ilkeler ve güvenilir hizmet
                </span>
              </div>
            </article>

            <article className="group relative isolate flex h-full flex-col overflow-hidden rounded-[2rem] border border-blue-100 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10 sm:p-9 lg:p-10">
              <span aria-hidden="true" className="absolute -right-5 -top-12 -z-10 text-[12rem] font-black leading-none text-[#1e7fd0]/[0.05] transition duration-300 group-hover:text-[#1e7fd0]/[0.08]">V</span>
              <div className="flex items-start justify-between gap-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf4fd] text-[#0a3a82] transition duration-300 group-hover:scale-105">
                  <Eye className="h-8 w-8" />
                </span>
                <span className="rounded-full bg-[#f4f9fe] px-3 py-1.5 text-xs font-extrabold tracking-[0.16em] text-blue-300">02 / V</span>
              </div>
              <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-[#1e7fd0]">Sürekli gelişim ve sağlık hizmeti</p>
              <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-3xl">Vizyonumuz</h3>
              <div className="mt-5 space-y-3 text-base leading-8 text-slate-700 sm:text-lg">
                <p>Çalışanlarımız ile birlikte sürekli gelişerek,</p>
                <p>ulusal ve uluslararası standartlarda sağlık hizmeti anlayışı ile yaşam kalitesini artırarak, sağlığın merkezi olmak.</p>
              </div>
              <div className="mt-auto pt-8">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0a3a82]">
                  <Activity className="h-4 w-4 text-[#1e7fd0]" />
                  Gelişim odaklı hizmet anlayışı
                </span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#f4f8fc] px-5 py-14 sm:py-20 lg:px-8 lg:py-24">
        <div aria-hidden="true" className="absolute -left-32 top-16 h-72 w-72 rounded-full bg-blue-100/70 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0a3a82] shadow-sm ring-1 ring-blue-100">
              <HeartHandshake className="h-6 w-6" />
            </span>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-[#1e7fd0]">Kurumsal ilkelerimiz</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-4xl">Değerlerimiz</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
              Sağlık hizmetlerimize ve ekip çalışmalarımıza yön veren ilkeler.
            </p>
          </div>
          <ul className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {values.map(({ label, icon: ValueIcon }, index) => (
              <li key={label} className="group relative flex min-h-32 items-center gap-4 overflow-hidden rounded-2xl border border-blue-100/80 bg-white p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-950/10 sm:p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eef6fd] text-[#0a3a82] transition duration-300 group-hover:bg-[#0a3a82] group-hover:text-white">
                  <ValueIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10px] font-extrabold tracking-[0.15em] text-blue-300">{String(index + 1).padStart(2, "0")}</span>
                  <span className="mt-1 block text-sm font-bold leading-6 text-slate-700">{label}</span>
                </span>
                <span aria-hidden="true" className="absolute -bottom-5 -right-2 text-6xl font-black text-[#0a3a82]/[0.025]">{String(index + 1).padStart(2, "0")}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="px-5 py-12 sm:py-16">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 rounded-3xl border border-blue-100 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-9 sm:py-7">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#eaf4fd] text-[#0a3a82]"><CheckCircle2 className="h-6 w-6" /></span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1e7fd0]">Kurumsal planımız</p>
              <h2 className="mt-1 text-xl font-extrabold text-[#0a2a5e]">Amaç ve hedeflerimiz</h2>
            </div>
          </div>
          <Link href="/amac-ve-hedefler" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0a3a82] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1e7fd0]">
            İncele <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
