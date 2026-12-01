import { Suspense, type ReactNode } from "react";
import SiteNavbar from "@/components/site/SiteNavbar";
import SiteFooter from "@/components/site/SiteFooter";
import SiteStructuredData from "@/components/site/SiteStructuredData";

function NavbarFallback() {
  return (
    <div
      aria-hidden="true"
      className="sticky top-0 z-50 h-[68px] border-b border-slate-200 bg-white md:h-[100px]"
    />
  );
}

function FooterFallback() {
  return <div aria-hidden="true" className="h-32 bg-[#071d35]" />;
}

export default function VisitorLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <SiteStructuredData />
      </Suspense>
      <Suspense fallback={<NavbarFallback />}>
        <SiteNavbar />
      </Suspense>
      {children}
      <Suspense fallback={<FooterFallback />}>
        <SiteFooter />
      </Suspense>
    </>
  );
}
