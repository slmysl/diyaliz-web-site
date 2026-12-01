import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";
import { createPageMetadata } from "@/lib/site-seo";

export const metadata = createPageMetadata({
  title: "Amaç ve Hedefler | Afyon Can Diyaliz",
  description: "Afyon Can Diyaliz’in kurumsal amacını ve sağlık hizmetlerine yönelik hedeflerini inceleyin.",
  path: "/amac-ve-hedefler",
});

const principles = [
  {
    number: "01",
    title: "Etkililik (kanıta dayalı tıp)",
    text: "Koruyucu tedaviyi ön planda tutarak, hemodiyaliz sorunlarını bilimsel ve etik kurallara uygun olarak yerine getirmek.",
    icon: Activity,
    accent: "text-[#0a3a82]",
    surface: "bg-[#eaf4fd]",
    border: "border-blue-100",
  },
  {
    number: "02",
    title: "Verimlilik",
    text: "Kalite standartlarına uygun çalışma ortamını sağlamak.",
    icon: CheckCircle2,
    accent: "text-[#1e7fd0]",
    surface: "bg-[#edf7ff]",
    border: "border-sky-100",
  },
  {
    number: "03",
    title: "Hakkaniyet (temel sağlık hukuku)",
    text: "Hasta ve çalışan memnuniyetlerini en üst düzeyde tutmak.",
    icon: ShieldCheck,
    accent: "text-[#174b91]",
    surface: "bg-[#edf3fc]",
    border: "border-indigo-100",
  },
  {
    number: "04",
    title: "İnsaniyet (hizmet kalitesi)",
    text: "Kaliteli ve kolay ulaşılabilir hemodiyaliz hizmeti sunmak.",
    icon: HeartHandshake,
    accent: "text-[#1477a8]",
    surface: "bg-[#eaf8fc]",
    border: "border-cyan-100",
  },
];

const targetGroups = [
  {
    title: "Hasta memnuniyeti ve güvenliği",
    description: "Hizmet kalitesi, hasta ihtiyaçları ve güvenli bakım",
    icon: HeartHandshake,
    items: [
      "Merkezimizde sunulan her türlü sağlık hizmetinin, hasta ve çalışan memnuniyetini sağlayacak şekilde verilmesini sağlamak.",
      "Hasta bekleme alanlarını ve oturma gruplarını hastalarımızın ihtiyaç, rahatlık ve konforunu karşılayacak şekilde düzenlemek.",
      "Hasta güvenliğini ve memnuniyetini artırmak.",
    ],
  },
  {
    title: "Çalışan gelişimi",
    description: "Çalışanların ihtiyaçları, gelişimi ve memnuniyeti",
    icon: Users,
    items: [
      "Diyaliz merkezi çalışanlarımızın sağlık hizmetleri ihtiyaçlarını karşılamak üzere uygun birimler oluşturmak.",
      "İhtiyaçlar doğrultusunda diyaliz merkezinde çalışacak idari ve sağlık personeli sayısını artırmak.",
      "Diyaliz merkezi çalışanlarına yönelik kişisel gelişim eğitimleri vermek.",
      "Çalışanlara yönelik hizmet içi eğitim faaliyetleri düzenlemek.",
      "Çalışanların güvenliğini ve memnuniyetini artırmak.",
    ],
  },
  {
    title: "Kalite ve teknoloji",
    description: "Yenilikçilik, teknik altyapı ve hizmetlerin sürekliliği",
    icon: Activity,
    items: [
      "Yenilikçi ve kendini geliştiren anlayışı benimsemek.",
      "Kalite çalışmalarına yönelik yenilikçi ekipler oluşturmak, ekip ruhuna ve takım çalışmasına önem vermek, tüm birimlerde yenilikçi düzenlemeler yapmak ve bunları sürekli güncel tutmak.",
      "Merkezin teknik altyapısına yönelik cihaz ve donanım eksikliklerini gidermek.",
      "Merkezimizin görsel alanlarını modernize etmek.",
      "Nitelikli hasta muayene ve tedavi hizmetlerinin sürekliliğini sağlamak, maddi kaynakları en ekonomik şekilde kullanarak daha fazla hastaya hizmet vermek.",
      "Modern teknolojik gelişmelerden yararlanarak kolay ulaşılabilir, disiplinli, nitelikli, ekonomik, sürekli gelişen ve güvenilir sağlık hizmeti sunmak.",
    ],
  },
  {
    title: "Kaynak yönetimi ve kurumsal gelişim",
    description: "Kaynakların verimli kullanımı ve kurumun fiziksel gelişimi",
    icon: Target,
    items: [
      "Merkezimizin elektrik tüketiminde tasarruf sağlamak.",
      "Merkez binasında gerekli görülen tamirat ve tadilatları yapmak.",
      "İsrafı önlemek.",
    ],
  },
];

export default function GoalsPage() {
  return (
    <main className="min-h-screen bg-white text-slate-800">
      <section className="relative isolate min-h-[380px] overflow-hidden bg-[#eaf4fd] sm:min-h-[420px] lg:min-h-[460px]">
        <div className="absolute inset-0 -z-20">
          <Image
            src="/images/diyaliz-salonu.jpg"
            alt="Afyon Can Diyaliz merkezinde hemodiyaliz hizmeti"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-white via-white/95 to-white/20" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-white/65 to-transparent" />
        <div className="mx-auto flex min-h-[380px] max-w-7xl flex-col justify-center px-5 py-14 sm:min-h-[420px] lg:min-h-[460px] lg:px-8">
          <nav aria-label="İçerik yolu" className="text-sm font-medium text-slate-500">
            <Link href="/" className="transition hover:text-[#1e7fd0]">Ana Sayfa</Link>
            <span className="mx-2 text-slate-300">/</span>
            <Link href="/hakkimizda" className="transition hover:text-[#1e7fd0]">Kurumsal</Link>
          </nav>
          <div className="mt-9 max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/90 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#1e7fd0] shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-cyan-500" />
              Kurumsal planımız
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-5xl lg:text-6xl">
              Amaç ve Hedefler
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              Sağlık hizmetlerimizin temel ilkeleri ve kurumsal hedeflerimiz.
            </p>
          </div>
        </div>
      </section>

      <section className="px-5 py-14 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1e7fd0]">Kurumsal amaç</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-4xl">Dört temel ilke</h2>
            </div>
            <p className="max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
              Bütün sağlık sistemlerinin ve hizmetlerinin dört temel ilkesi olan:
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {principles.map((principle) => (
              <article key={principle.number} className={`group relative isolate flex min-h-[290px] flex-col overflow-hidden rounded-3xl border ${principle.border} bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10 sm:p-6`}>
                <span aria-hidden="true" className="absolute -right-1 -top-6 -z-10 text-[8rem] font-black leading-none text-[#0a3a82]/[0.035]">{principle.number}</span>
                <div className="flex items-start justify-between gap-3">
                  <span className={`flex h-16 w-16 items-center justify-center rounded-2xl ${principle.surface} ${principle.accent} transition duration-300 group-hover:scale-105`}>
                    <principle.icon className="h-8 w-8" strokeWidth={1.7} />
                  </span>
                  <span className="pt-1 text-xs font-extrabold tracking-[0.18em] text-blue-300">İLKE {principle.number}</span>
                </div>
                <h3 className="mt-6 text-lg font-extrabold leading-6 text-[#0a2a5e]">{principle.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">{principle.text}</p>
              </article>
            ))}
          </div>
          <p className="mt-7 flex items-start gap-3 rounded-2xl border border-blue-100 bg-[#f2f8fe] px-5 py-4 text-sm font-semibold leading-7 text-[#0a2a5e] sm:px-6 sm:text-base">
            <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-[#1e7fd0]" />
            Bu ilkeleri yerine getirerek kurumumuzun amacı doğrultusunda hizmet vermekteyiz.
          </p>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#f4f8fc] px-5 py-14 sm:py-20 lg:px-8 lg:py-24">
        <div aria-hidden="true" className="absolute -right-36 top-0 h-96 w-96 rounded-full bg-blue-100/60 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <div className="mb-9 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1e7fd0]">Kurumsal hedefler</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-4xl">Sürekli gelişim için hedeflerimiz</h2>
            </div>
            <p className="max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
              Hasta ve çalışan memnuniyeti, kaliteli sağlık hizmeti ve kurumsal gelişim için belirlenen hedefler.
            </p>
          </div>

          <div className="space-y-6">
            {targetGroups.map((group, groupIndex) => {
              const targetOffset = targetGroups
                .slice(0, groupIndex)
                .reduce((count, previousGroup) => count + previousGroup.items.length, 0);
              const GroupIcon = group.icon;

              return (
                <section key={group.title} className="overflow-hidden rounded-[1.75rem] border border-blue-100 bg-white shadow-sm">
                  <header className="flex flex-col gap-4 border-b border-blue-50 bg-gradient-to-r from-white via-white to-[#f2f8fe] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-6">
                    <div className="flex items-center gap-4">
                      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#eaf4fd] text-[#0a3a82] ring-1 ring-blue-100">
                        <GroupIcon className="h-7 w-7" />
                      </span>
                      <div>
                        <h3 className="text-lg font-extrabold text-[#0a2a5e] sm:text-xl">{group.title}</h3>
                        <p className="mt-1 text-sm text-slate-500">{group.description}</p>
                      </div>
                    </div>
                    <span className="ml-[4.5rem] w-fit rounded-full bg-[#f2f8fe] px-3 py-1.5 text-xs font-bold text-[#0a3a82] sm:ml-0">
                      {String(group.items.length).padStart(2, "0")} hedef
                    </span>
                  </header>
                  <ol className="grid gap-3 p-4 sm:grid-cols-2 sm:p-6">
                    {group.items.map((item, itemIndex) => (
                      <li key={item} className="group/item flex h-full items-start gap-3 rounded-2xl border border-slate-100 bg-[#fcfdff] p-4 transition duration-300 hover:border-blue-200 hover:bg-white hover:shadow-md sm:p-5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf4fd] text-xs font-extrabold text-[#0a3a82] transition group-hover/item:bg-[#0a3a82] group-hover/item:text-white">
                          {String(targetOffset + itemIndex + 1).padStart(2, "0")}
                        </span>
                        <span className="pt-1 text-sm leading-7 text-slate-700">{item}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-5 py-12 sm:py-16 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 rounded-3xl border border-blue-100 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-9 sm:py-7">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#eaf4fd] text-[#0a3a82]"><Target className="h-6 w-6" /></span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#1e7fd0]">Kurumsal yaklaşımımız</p>
              <h2 className="mt-1 text-xl font-extrabold text-[#0a2a5e]">Misyon ve vizyonumuz</h2>
            </div>
          </div>
          <Link href="/misyon-vizyon" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0a3a82] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1e7fd0]">
            İncele <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
