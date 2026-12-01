import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { getPublicSiteSettings } from "@/lib/server-data";
import { createPageMetadata } from "@/lib/site-seo";

export const instant = false;

export const metadata: Metadata = createPageMetadata({
  title: "İletişim | Afyon Can Diyaliz",
  description: "Afyon Can Diyaliz iletişim bilgileri ve konum bilgisi.",
  path: "/iletisim",
});

export default async function ContactPage() {
  const settings = await getPublicSiteSettings();
  const phone = settings?.phone?.trim() || "";
  const email = settings?.email?.trim() || "";
  const address = "Selçuklu Mah. Atatürk Cad. No: 54/A, Afyonkarahisar";
  const workingHours = settings?.workingHours?.trim() || "";
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&output=embed`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

  const cards = [
    phone ? { label: "Telefon", value: phone, href: `tel:${phone.replace(/[^\d+]/g, "")}`, icon: Phone } : null,
    email ? { label: "E-posta", value: email, href: `mailto:${email}`, icon: Mail } : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <main className="min-h-[60vh] bg-white text-slate-800">
      <section className="bg-gradient-to-br from-[#f2f8fe] via-white to-[#eaf5fc] px-5 py-12 sm:py-14">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1e7fd0]">Afyon Can Diyaliz</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-5xl">İletişim</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">Sorularınız ve bilgi talepleriniz için mevcut iletişim kanallarımızdan bize ulaşabilirsiniz.</p>
        </div>
      </section>

      <section className="px-5 py-10 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-4">
            {cards.map(({ label, value, href, icon: Icon }) => (
              <a key={label} href={href} className="flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eaf4fd] text-[#0a3a82]"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0"><span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span><span className="mt-1 block break-words font-bold text-[#0a2a5e]">{value}</span></span>
              </a>
            ))}
            {address && (
              <article className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eaf4fd] text-[#0a3a82]"><MapPin className="h-5 w-5" /></span>
                <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Adres</p><p className="mt-1 break-words font-bold leading-6 text-[#0a2a5e]">{address}</p><a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex text-sm font-bold text-[#1e7fd0] hover:underline">Yol tarifi alın</a></div>
              </article>
            )}
            {workingHours && <div className="rounded-2xl border border-blue-100 bg-[#f6faff] p-5"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Çalışma saatleri</p><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{workingHours}</p></div>}
            {!cards.length && !address && !workingHours && <p className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm leading-6 text-slate-600">İletişim bilgileri şu anda görüntülenemiyor.</p>}
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-[#f4f8fc] shadow-sm">
            <iframe
              src={mapEmbedUrl}
              title="Afyon Can Diyaliz konum haritası"
              width="600"
              height="420"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="block h-[320px] w-full border-0 sm:h-[420px]"
            />
            <div className="flex flex-col gap-3 border-t border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="break-words text-sm leading-6 text-slate-600">{address}</p>
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-[#0a3a82] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1e70b8]">Yol tarifi alın</a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
