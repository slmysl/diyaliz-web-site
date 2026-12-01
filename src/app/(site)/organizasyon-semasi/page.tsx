import Link from "next/link";
import {
  ArrowDown,
  Building2,
  HeartPulse,
  Network,
  ShieldCheck,
  Stethoscope,
  Wrench,
} from "lucide-react";
import { createPageMetadata } from "@/lib/site-seo";

export const metadata = createPageMetadata({
  title: "Organizasyon Şeması | Afyon Can Diyaliz",
  description: "Afyoncan Diyaliz Merkezi organizasyon yapısı.",
  path: "/organizasyon-semasi",
});

type OrganizationNode = {
  label: string;
  tone?: "root" | "management" | "clinical" | "unit" | "external";
  icon?: typeof Building2;
  children?: OrganizationNode[];
};

const organizationChart: OrganizationNode = {
  label: "ŞİRKET MÜDÜRÜ",
  tone: "root",
  icon: Building2,
  children: [
    { label: "MUHASEBE", tone: "unit" },
    { label: "İŞ YERİ HEKİMİ", tone: "unit", icon: Stethoscope },
    { label: "İŞ GVN. UZM.", tone: "unit", icon: ShieldCheck },
    {
      label: "MESUL MÜDÜR",
      tone: "management",
      icon: ShieldCheck,
      children: [
        { label: "KALİTE YÖNETİ", tone: "unit" },
        { label: "İNSAN KAYNAKLARI", tone: "unit" },
        {
          label: "SORUMLU UZM. HEKİM",
          tone: "clinical",
          icon: Stethoscope,
          children: [
            { label: "DİYETİSYEN", tone: "unit" },
            { label: "ENFEKSİYON BİRİMİ", tone: "clinical", icon: ShieldCheck },
            {
              label: "SORUMLU HEKİM",
              tone: "clinical",
              icon: Stethoscope,
              children: [
                {
                  label: "SORUMLU HEMŞİRE",
                  tone: "management",
                  icon: HeartPulse,
                  children: [
                    { label: "DİYALİZ TEKNİKERİ", tone: "unit" },
                    { label: "DİYALİZ HEMŞİRESİ", tone: "unit" },
                    { label: "DİYALİZ TEKNİSYENİ", tone: "unit" },
                    { label: "YARDIMCI PERSONEL", tone: "unit" },
                    { label: "ŞOFÖR", tone: "unit" },
                    { label: "TIBBİ SEKRETER", tone: "unit" },
                    {
                      label: "DIŞ HİZMETLER",
                      tone: "external",
                      icon: Wrench,
                      children: [
                        { label: "LABORATUVAR", tone: "unit" },
                        { label: "SU SİSTEMİ TEKNİK SERVİSİ", tone: "unit" },
                        { label: "HEMODİYALİZ CİHAZI TEKNİK SERVİSİ", tone: "unit" },
                        { label: "TIBBİ ATIK", tone: "unit" },
                        { label: "GÖRÜNTÜLEME", tone: "unit" },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const nodeTones: Record<NonNullable<OrganizationNode["tone"]>, string> = {
  root: "border-[#0a2a5e] bg-[#0a2a5e] text-white shadow-lg shadow-blue-950/15",
  management: "border-blue-200 bg-gradient-to-br from-[#eaf4fd] to-white text-[#0a2a5e]",
  clinical: "border-sky-200 bg-gradient-to-br from-[#f0f8ff] to-white text-[#0a2a5e]",
  unit: "border-slate-200 bg-white text-slate-700",
  external: "border-cyan-200 bg-gradient-to-br from-[#eaf8fc] to-white text-[#0a2a5e]",
};

function OrganizationCard({ node, isRoot = false, className = "" }: { node: OrganizationNode; isRoot?: boolean; className?: string }) {
  const NodeIcon = node.icon;
  const tone = nodeTones[node.tone ?? "unit"];

  return (
    <article className={`flex min-h-16 w-full min-w-0 items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-center shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:gap-3 sm:px-4 ${tone} ${isRoot ? "min-h-20 max-w-xl rounded-3xl px-5 py-5 text-base font-extrabold sm:text-xl" : "text-xs font-bold leading-5 sm:text-sm"} ${className}`}>
      {NodeIcon && <NodeIcon aria-hidden="true" className={`h-5 w-5 shrink-0 ${node.tone === "root" ? "text-cyan-200" : "text-[#1e7fd0]"}`} />}
      <span className="min-w-0 break-words">{node.label}</span>
    </article>
  );
}

function StaffNode({ node }: { node: OrganizationNode }) {
  return (
    <li className={`relative flex min-w-0 list-none flex-col items-stretch pt-4 before:absolute before:left-1/2 before:top-0 before:h-4 before:border-l before:border-blue-300 ${node.tone === "external" ? "sm:col-span-3 lg:col-span-4" : ""}`}>
      <OrganizationCard node={node} className="h-full" />
      {node.children && (
        <div className="external-services-group relative mt-3 rounded-2xl border border-cyan-100 bg-cyan-50/70 p-2 pt-4 sm:p-3 sm:pt-4">
          <span aria-hidden="true" className="absolute left-1/2 top-0 h-4 border-l border-cyan-300" />
          <ul className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {node.children.map((child) => (
              <li key={child.label} className="min-w-0 list-none">
                <OrganizationCard node={child} className="min-h-14" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

function SpecialistBranch({ node }: { node: OrganizationNode }) {
  const physician = node.children?.find((child) => child.label === "SORUMLU HEKİM");
  const nurse = physician?.children?.find((child) => child.label === "SORUMLU HEMŞİRE");
  const peerRoles = node.children?.filter((child) => child !== physician) ?? [];

  return (
    <li className="relative col-span-1 min-w-0 list-none sm:col-span-2 lg:col-span-3">
      <div className="flex flex-col items-center">
        <OrganizationCard node={node} className="max-w-xl" />
      </div>

      <div className="specialist-children-grid relative mt-5 w-full min-w-0 pt-5 before:absolute before:left-1/2 before:top-0 before:h-5 before:border-l before:border-blue-300">
        <span aria-hidden="true" className="absolute left-[16.666%] right-[16.666%] top-5 hidden border-t border-blue-200 sm:block" />
        <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {peerRoles.map((role) => (
            <li key={role.label} className="relative min-w-0 list-none pt-3 before:absolute before:left-1/2 before:top-0 before:h-3 before:border-l before:border-blue-300">
              <OrganizationCard node={role} className="h-full" />
            </li>
          ))}
          {physician && (
            <li className="relative min-w-0 list-none pt-3 before:absolute before:left-1/2 before:top-0 before:h-3 before:border-l before:border-blue-300">
              <OrganizationCard node={physician} />
              {nurse && (
                <div className="relative mt-4 pt-4 before:absolute before:left-1/2 before:top-0 before:h-4 before:border-l before:border-blue-300">
                  <OrganizationCard node={nurse} />
                </div>
              )}
            </li>
          )}
        </ul>
      </div>

      {nurse?.children && (
        <div className="relative mt-5 w-full min-w-0 pt-5 before:absolute before:left-1/2 before:top-0 before:h-5 before:border-l before:border-blue-300 sm:before:left-[83.333%]">
          <span aria-hidden="true" className="absolute left-[8.333%] right-[8.333%] top-5 hidden border-t border-blue-200 sm:block" />
          <ul className="nurse-staff-grid grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {nurse.children.map((staffNode) => (
              <StaffNode key={staffNode.label} node={staffNode} />
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

function OrganizationNodeCard({ node, isRoot = false }: { node: OrganizationNode; isRoot?: boolean }) {
  if (node.label === "SORUMLU UZM. HEKİM") return <SpecialistBranch node={node} />;

  return (
    <li className={`relative flex min-w-0 list-none flex-col items-center ${isRoot ? "w-full" : "w-full pt-3 sm:pt-4"} ${node.label === "MESUL MÜDÜR" ? "sm:col-span-2 lg:col-span-4" : ""}`}>
      {!isRoot && <span aria-hidden="true" className="absolute left-1/2 top-0 z-0 h-3 border-l border-blue-300 sm:h-4" />}
      <OrganizationCard node={node} isRoot={isRoot} />
      {node.children && (
        <div className="relative mt-4 w-full min-w-0 pt-5 before:absolute before:left-1/2 before:top-0 before:h-5 before:border-l before:border-blue-200 sm:mt-5">
          <span aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-5 hidden border-t border-blue-200 sm:block" />
          <ul className={`relative z-10 grid w-full min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 ${isRoot ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {node.children.map((child) => (
              <OrganizationNodeCard key={child.label} node={child} />
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

export default function OrganizationChartPage() {
  return (
    <main className="min-h-screen bg-white text-slate-800">
      <section className="relative overflow-hidden bg-gradient-to-br from-[#f2f8fe] via-white to-[#eaf5fc] px-5 py-14 sm:py-18 lg:px-8 lg:py-20">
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
              Kurumsal yapı
            </span>
            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-[#0a2a5e] sm:text-4xl lg:text-5xl">
              Afyoncan Diyaliz Merkezi Organizasyon Şeması
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Görev ve birimler aralarındaki hiyerarşik bağlantılarla gösterilmiştir.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-[#0a3a82] ring-1 ring-blue-100">
              <ArrowDown className="h-4 w-4" />
              Responsive dikey hiyerarşi · tüm birimler ekrana sığar
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-10 sm:px-5 sm:py-14 lg:px-8 lg:py-16">
        <div className="mx-auto w-full max-w-screen-2xl min-w-0">
          <div className="w-full min-w-0 rounded-3xl border border-blue-100 bg-[#f8fbff] p-3 shadow-sm sm:p-5 lg:p-8">
            <ol className="m-0 flex w-full min-w-0 flex-col items-center p-0">
              <OrganizationNodeCard node={organizationChart} isRoot />
            </ol>
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-slate-500 sm:text-sm">
            <Network aria-hidden="true" className="h-4 w-4 shrink-0 text-[#1e7fd0]" />
            Şemadaki çizgiler birimler arasındaki organizasyon bağlantılarını gösterir.
          </p>
        </div>
      </section>
    </main>
  );
}
