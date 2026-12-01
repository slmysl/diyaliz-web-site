import Link from "next/link";
import {
  Activity,
  ArrowDown,
  Building2,
  HeartHandshake,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { createPageMetadata } from "@/lib/site-seo";

export const metadata = createPageMetadata({
  title: "Kurumsal Faaliyet Şeması | Afyon Can Diyaliz",
  description: "Diyaliz Merkezi SKS Seti kurumsal faaliyet Şeması.",
  path: "/kurumsal-faaliyet-semasi",
});

type ActivityNode = {
  title: string;
  children?: string[];
};

const activitySections = [
  {
    number: "01",
    title: "1. KURUMSAL HİZMETLER",
    icon: Building2,
    accent: "text-[#0a3a82]",
    surface: "bg-[#eaf4fd]",
    border: "border-blue-100",
    nodes: [
      { title: "KURUMSAL YAPI", children: ["ORGANİZASYON YAPISI", "MİSYON, VİZYON VE DEĞERLER"] },
      { title: "KALİTE YÖNETİMİ", children: ["KALİTE YÖNETİM BİRİMİ", "ÖZ DEĞERLENDİRME", "HASTA GÜVENLİĞİ KOMİTESİ", "ÇALIŞAN GÜVENLİĞİ KOMİTESİ", "EĞİTİM KOMİTESİ", "TESİS GÜVENLİĞİ KOMİTESİ"] },
      { title: "DOKÜMAN YÖNETİMİ", children: ["DIŞ KAYNAKLI DOKÜMAN", "PANOLARA ASILACAK DOKÜMAN"] },
      { title: "RİSK YÖNETİMİ" },
      { title: "İSTENMEYEN OLAY BİLDİRİM SİSTEMİ" },
      { title: "ACİL DURUM VE AFET YÖNETİMİ", children: ["ACİL DURUM VE AFET YÖNETİM EKİBİ", "ACİL DURUM VE AFET YÖNETİMİNE YÖNELİK EĞİTİM", "KIRMIZI KOD"] },
      { title: "EĞİTİM YÖNETİMİ", children: ["UYUM EĞİTİMLERİ", "HİZMET İÇİ EĞİTİMLER", "HASTA YAKINI EĞİTİMLERİ"] },
      { title: "SOSYAL SORUMLULUK" },
    ] satisfies ActivityNode[],
  },
  {
    number: "02",
    title: "2. HASTA VE ÇALIŞAN ODAKLI HİZMETLER",
    icon: HeartHandshake,
    accent: "text-[#1765a5]",
    surface: "bg-[#edf7ff]",
    border: "border-sky-100",
    nodes: [
      { title: "HASTA DENEYİMİ", children: ["HASTA HAKLARI", "HASTA GÖRÜŞ ÖNERİ VE ŞİKAYETLERİ", "HASTA MEMNUNİYET ANKETLERİ", "HASTA RIZASI", "HASTA MAHREMİYETİ"] },
      { title: "SAĞLIKLI ÇALIŞMA YAŞAMI", children: ["İNSAN KAYNAKLARI", "YILLIK HEDEFLER", "SAĞLIK TARAMALARI", "ÇALIŞMA GÜVENLİĞİ", "ÇALIŞAN GÖRÜŞ ÖNERİ VE ŞİKAYET", "ÇALIŞAN MEMNUNİYET ANKETLERİ"] },
    ] satisfies ActivityNode[],
  },
  {
    number: "03",
    title: "3. SAĞLIK HİZMETLERİ",
    icon: Stethoscope,
    accent: "text-[#087f91]",
    surface: "bg-[#eaf8fc]",
    border: "border-cyan-100",
    nodes: [
      { title: "HASTA BAKIMI" },
      { title: "İLAÇ YÖNETİMİ", children: ["İLAÇ İSTEM KURALLARI", "ADVERS ETKİ"] },
      { title: "ENFEKSİYONLARIN ÖNLENMESİ", children: ["ENFEKSİYON KONTROL KOMİTESİ", "EL HİJYENİ"] },
      { title: "LABORATUVAR HİZMETLERİ" },
    ] satisfies ActivityNode[],
  },
  {
    number: "04",
    title: "4. DESTEK HİZMETLERİ",
    icon: ShieldCheck,
    accent: "text-[#254a91]",
    surface: "bg-[#eef3fc]",
    border: "border-indigo-100",
    nodes: [
      { title: "TESİS YÖNETİMİ", children: ["BİNA TURLARI", "TESİS KAYNAKLI DÜŞMELER", "ÇEVRE DÜZENLENMESİ", "TEKNİK EKİPMANLARIN GÜVENLİ KULLANIMI"] },
      { title: "ATIK YÖNETİMİ" },
      { title: "DIŞ KAYNAKLI KULLANIM" },
      { title: "TIBBİ KAYIT VE ARŞİV HİZMETLERİ", children: ["BİLGİ MAHREMİYETİ"] },
      { title: "OTELCİLİK HİZMETLERİ", children: ["TEMİZLİK HİZMETLERİ", "MUTFAK HİZMETLERİ"] },
    ] satisfies ActivityNode[],
  },
  {
    number: "05",
    title: "5. GÖSTERGE YÖNETİMİ",
    icon: Activity,
    accent: "text-[#126c9c]",
    surface: "bg-[#edf8fb]",
    border: "border-sky-100",
    nodes: [
      { title: "GÖSTERGELERİN İZLENMESİ" },
      { title: "KALİTE GÖSTERGELERİ", children: ["HİZMET KALİTE GÖSTERGELERİ", "KLİNİK KALİTE GÖSTERGELERİ"] },
    ] satisfies ActivityNode[],
  },
];

function ActivityBranch({ node }: { node: ActivityNode }) {
  return (
    <li className="relative min-w-0 list-none">
      <article className="relative rounded-2xl border border-blue-100 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-5">
        <h3 className="flex items-start gap-3 text-sm font-extrabold leading-6 text-[#0a2a5e] sm:text-base">
          <span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#1e7fd0] ring-4 ring-[#eaf4fd]" />
          {node.title}
        </h3>
        {node.children && (
          <ul className="mt-4 space-y-2 border-l-2 border-blue-100 pl-4 sm:pl-5">
            {node.children.map((child) => (
              <li key={child} className="relative flex min-w-0 items-start gap-2.5 py-1 text-xs font-medium leading-5 text-slate-600 before:absolute before:-left-4 before:top-3.5 before:w-3 before:border-t before:border-blue-200 sm:text-sm sm:before:-left-5 sm:before:w-4">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6ca9db]" />
                <span className="min-w-0 break-words">{child}</span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </li>
  );
}

export default function CorporateActivityDiagramPage() {
  return (
    <main className="min-h-screen bg-white text-slate-800">
      <section className="relative overflow-hidden bg-gradient-to-br from-[#f2f8fe] via-white to-[#eaf5fc] px-5 py-14 sm:py-16 lg:px-8 lg:py-20">
        <div aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sky-200/35 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <nav aria-label="İçerik yolu" className="text-sm font-medium text-slate-500">
            <Link href="/" className="transition hover:text-[#1e7fd0]">Ana Sayfa</Link>
            <span className="mx-2 text-slate-300">/</span>
            <Link href="/hakkimizda" className="transition hover:text-[#1e7fd0]">Kurumsal</Link>
          </nav>
          <div className="mt-8 max-w-4xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/85 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#1e7fd0] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-cyan-500" />
              Diyaliz Merkezi SKS Seti
            </span>
            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-[#0a2a5e] sm:text-4xl lg:text-5xl">
              Diyaliz Merkezi SKS Seti – Kurumsal Faaliyet Şeması
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Kurumsal hizmetlerden gösterge yönetimine uzanan faaliyet başlıkları ve alt bileşenleri.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-[#0a3a82] ring-1 ring-blue-100">
              <ArrowDown className="h-4 w-4" />
              5 ana başlık · tüm bileşenler görünür
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-5 sm:py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto flex max-w-xl flex-col items-center text-center">
            <div className="rounded-2xl border border-[#0a2a5e] bg-[#0a2a5e] px-6 py-5 text-white shadow-lg shadow-blue-950/15 sm:px-10">
              <Building2 aria-hidden="true" className="mx-auto h-7 w-7 text-cyan-200" />
              <h2 className="mt-2 text-lg font-extrabold tracking-wide sm:text-xl">DİYALİZ MERKEZİ SKS SETİ</h2>
              <p className="mt-1 text-xs font-medium text-blue-100">Kurumsal faaliyetlerin ana yapısı</p>
            </div>
            <span aria-hidden="true" className="h-8 border-l-2 border-blue-300" />
          </div>
          <div className="relative grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 xl:grid-cols-3 xl:gap-x-7 xl:gap-y-8">
          {activitySections.map((section) => {
            const SectionIcon = section.icon;
            const itemCount = section.nodes.reduce((count, node) => count + 1 + (node.children?.length ?? 0), 0);

            return (
              <section key={section.number} className={`relative min-w-0 overflow-hidden rounded-[1.75rem] border ${section.border} bg-white shadow-sm shadow-blue-950/5 before:absolute before:left-1/2 before:top-0 before:h-5 before:border-l-2 before:border-blue-300`}>
                <header className={`relative flex flex-col gap-4 overflow-hidden ${section.surface} px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-6`}>
                  <div className="absolute -right-3 -top-8 text-8xl font-black leading-none text-[#0a3a82]/[0.04]" aria-hidden="true">{section.number}</div>
                  <div className="relative flex items-center gap-4">
                    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white ${section.accent} shadow-sm ring-1 ring-white/80`}>
                      <SectionIcon className="h-7 w-7" strokeWidth={1.8} />
                    </span>
                    <div>
                      <p className={`text-[10px] font-extrabold tracking-[0.2em] ${section.accent}`}>ANA BAŞLIK {section.number}</p>
                      <h2 className="mt-1 text-lg font-extrabold leading-6 text-[#0a2a5e] sm:text-xl lg:text-2xl">{section.title}</h2>
                    </div>
                  </div>
                  <span className="relative ml-[4.5rem] w-fit rounded-full bg-white/85 px-3 py-1.5 text-xs font-bold text-[#0a3a82] ring-1 ring-blue-100 sm:ml-0">
                    {itemCount} başlık
                  </span>
                </header>
                <div className="p-4 sm:p-6 lg:p-7">
                  <ol className="relative grid min-w-0 grid-cols-1 gap-3 sm:gap-4">
                    {section.nodes.map((node) => (
                      <ActivityBranch key={node.title} node={node} />
                    ))}
                  </ol>
                </div>
              </section>
            );
          })}
          </div>
        </div>
      </section>
    </main>
  );
}
