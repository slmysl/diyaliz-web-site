import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, Phone } from "lucide-react";
import { getPublicSiteSettings } from "@/lib/server-data";
import { siteNavigation } from "@/lib/site-navigation";
import SiteNavigationLinks from "./SiteNavigationLinks";

export default async function SiteNavbar() {
  const settings = await getPublicSiteSettings();

  const siteName = settings?.siteName?.trim() || "Afyon Can Diyaliz";
  const phone = settings?.phone?.trim() || "";
  const phoneHref = phone.replace(/[^\d+]/g, "");
  const email = settings?.email?.trim() || "";

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      <div className="hidden bg-[#0a3a82] text-white md:block">
        <div className="mx-auto flex max-w-[1440px] items-center gap-6 px-5 py-1.5 text-xs lg:px-8">
          {phone && phoneHref && <a href={`tel:${phoneHref}`} className="inline-flex items-center gap-2 text-white/90 transition hover:text-white"><Phone aria-hidden="true" className="h-3.5 w-3.5" />{phone}</a>}
          {email && <a href={`mailto:${email}`} className="inline-flex items-center gap-2 text-white/90 transition hover:text-white"><Mail aria-hidden="true" className="h-3.5 w-3.5" />{email}</a>}
          <span className="ml-auto inline-flex items-center gap-2 text-white/85"><MapPin aria-hidden="true" className="h-3.5 w-3.5" />Afyonkarahisar</span>
        </div>
      </div>
      <div className="mx-auto flex min-h-[68px] max-w-[1440px] items-center justify-between gap-3 px-4 py-2 md:min-h-[100px] sm:px-5 lg:px-8">
        <Link href="/" aria-label={`${siteName} ana sayfa`} className="flex min-w-0 shrink-0 items-center">
          <Image src="/images/afyoncan-logo.png" alt={siteName} width={350} height={60} priority sizes="(max-width: 639px) 170px, (max-width: 1279px) 200px, 220px" className="h-auto w-[170px] object-contain sm:w-[200px] xl:w-[220px]" />
        </Link>
        <SiteNavigationLinks links={siteNavigation} />
      </div>
    </header>
  );
}
