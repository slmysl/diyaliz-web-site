import type { Metadata } from "next";
import { CalendarDays, Clock3, ShieldCheck } from "lucide-react";
import AppointmentRequestForm from "@/components/appointments/AppointmentRequestForm";
import { createPageMetadata } from "@/lib/site-seo";

export const metadata: Metadata = createPageMetadata({
  title: "Randevu Al | Afyon Can Diyaliz",
  description: "Afyon Can Diyaliz merkezine tarih ve saat tercihinizi ileterek randevu talebinde bulunun.",
  path: "/randevu-al",
});

export default function AppointmentPage() {
  return (
    <main className="min-h-screen bg-[#f3f7fb] px-5 py-10 text-slate-800 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[#1e70b8]"><CalendarDays className="h-4 w-4" />Afyon Can Diyaliz</span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0a2a5e] sm:text-4xl">Randevu Talebi</h1>
          <p className="mt-3 text-base leading-7 text-slate-600">Tarih ve saat tercihinizi paylaşın. Talebiniz değerlendirildikten sonra sizinle iletişime geçilecektir.</p>
        </header>

        <div className="mt-8 grid overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:grid-cols-[0.72fr_1.28fr]">
          <aside className="bg-[#0a3a82] p-6 text-white sm:p-8 lg:p-9">
            <h2 className="text-xl font-bold">Talep süreci</h2>
            <p className="mt-3 text-sm leading-7 text-blue-50">Formdaki iletişim bilgilerinizi ve tercih ettiğiniz zamanı paylaşın. Gönderiminiz kesinleşmiş bir randevu oluşturmaz; talebiniz incelendikten sonra sizinle iletişime geçilir.</p>
            <div className="mt-7 space-y-4 border-t border-white/20 pt-5">
              <p className="flex items-start gap-3 text-sm leading-6 text-blue-50"><Clock3 className="mt-0.5 h-5 w-5 shrink-0" />Tercih ettiğiniz tarih ve saati formda belirtin.</p>
              <p className="flex items-start gap-3 text-sm leading-6 text-blue-50"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />İletişim bilgileriniz talebiniz hakkında size ulaşmak için kullanılır.</p>
            </div>
          </aside>
          <section aria-labelledby="appointment-form-title" className="min-w-0 p-5 sm:p-8 lg:p-9">
            <h2 id="appointment-form-title" className="text-xl font-bold text-[#0a2a5e]">Randevu talep formu</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Adınızı, telefon numaranızı ve tercih ettiğiniz tarih ile saati girin.</p>
            <AppointmentRequestForm />
          </section>
        </div>
      </div>
    </main>
  );
}
