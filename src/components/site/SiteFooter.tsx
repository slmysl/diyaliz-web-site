import Link from "next/link";
import { getPublicSiteSettings } from "@/lib/server-data";

const footerLinks = [
  ["Hakkımızda", "/hakkimizda"],
  ["Doktorlarımız", "/doktorlar"],
  ["Merkezlerimiz", "/merkezlerimiz"],
  ["Galeri", "/galeri"],
  ["Blog", "/blog"],
  ["Sıkça Sorulan Sorular", "/sikca-sorulan-sorular"],
  ["İletişim", "/iletisim"],
] as const;

export default async function SiteFooter() {
  const settings = await getPublicSiteSettings();

  const siteName = settings?.siteName?.trim() || "Afyon Can Diyaliz";
  const phone = settings?.phone?.trim() || "0 272 213 30 09";
  const email = settings?.email?.trim() || "afyoncan@gmail.com";
  const address = "Selçuklu Mah. Atatürk Cad. No: 54/A, Afyonkarahisar";
  const mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
  const phoneHref = phone.replace(/[^\d+]/g, "");

  return (
    <footer className="bg-[#071d35] px-5 py-9 text-white lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-9 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-12">
        <div>
          <Link href="/" className="text-lg font-extrabold tracking-tight">
            {siteName}
          </Link>
          <p className="mt-2 max-w-md text-sm leading-6 text-blue-100/75">
            Diyaliz yolculuğunuz boyunca güvenli ve özenli bakım için yanınızdayız.
          </p>
          <address className="mt-5 flex flex-col gap-2 not-italic text-sm text-blue-50/90">
            <a className="w-fit hover:text-cyan-200" href={`tel:${phoneHref}`}>
              {phone}
            </a>
            <a className="w-fit hover:text-cyan-200" href={`mailto:${email}`}>
              {email}
            </a>
            <a
              className="max-w-sm leading-6 hover:text-cyan-200"
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {address} · Yol tarifi
            </a>
          </address>
        </div>
        <nav
          aria-label="Alt menü"
          className="grid content-start gap-x-8 gap-y-3 text-sm font-semibold text-blue-50/85 sm:grid-cols-2"
        >
          {footerLinks.map(([label, href]) => (
            <Link key={href} href={href} className="transition hover:text-cyan-200">
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mx-auto mt-8 flex max-w-7xl flex-col gap-2 border-t border-white/15 pt-5 text-xs text-blue-100/60 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} {siteName}. Tüm hakları saklıdır.</p>
        <p className="text-left text-[11px] text-blue-100/50 sm:text-right">
          Developer by Uysal Yazılım
        </p>
      </div>
    </footer>
  );
}
