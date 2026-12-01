"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import type { SiteNavigationLink } from "@/lib/site-navigation";

type Props = { links: SiteNavigationLink[] };

function DesktopItem({ item }: { item: SiteNavigationLink }) {
  const linkClass = "inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-semibold tracking-wide text-slate-700 transition-colors hover:text-[#0a3a82] 2xl:text-[11px]";
  const link = item.external ? (
    <a href={item.href} target="_blank" rel="noreferrer" className={linkClass}>{item.label}</a>
  ) : (
    <Link href={item.href} className={linkClass}>{item.label}{item.items?.length ? <ChevronDown aria-hidden="true" className="h-3 w-3" /> : null}</Link>
  );

  if (!item.items?.length) return <li className="shrink-0">{link}</li>;

  return (
    <li className="group relative shrink-0">
      {link}
      <ul className="invisible absolute left-0 top-full z-50 mt-3 min-w-52 translate-y-1 rounded-md border border-slate-200 bg-white py-2 opacity-0 shadow-lg transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
        {item.items.map((child) => (
          <li key={child.href}>
            {child.external ? <a href={child.href} target="_blank" rel="noreferrer" className="block whitespace-nowrap px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0a3a82]">{child.label}</a> : <Link href={child.href} className="block whitespace-nowrap px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0a3a82]">{child.label}</Link>}
          </li>
        ))}
      </ul>
    </li>
  );
}

export default function SiteNavigationLinks({ links }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const menuLinks = links.filter((item) => item.label !== "Randevu Al");
  const appointmentLink = links.find((item) => item.label === "Randevu Al");

  useEffect(() => {
    if (!isOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isOpen]);

  return (
    <>
      <nav aria-label="Ana menü" className="hidden min-w-0 flex-1 items-center justify-center xl:flex">
        <ul className="flex flex-nowrap items-center gap-3 2xl:gap-4">
          {menuLinks.map((item) => <DesktopItem key={item.href} item={item} />)}
        </ul>
      </nav>
      {appointmentLink && (
        <Link href={appointmentLink.href} className="hidden min-h-10 shrink-0 items-center justify-center whitespace-nowrap rounded bg-[#0a3a82] px-3 text-xs font-bold text-white transition-colors hover:bg-[#082d64] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e70b8] xl:inline-flex 2xl:px-4">
          {appointmentLink.label}
        </Link>
      )}

      <button
        type="button"
        aria-label={isOpen ? "Menüyü kapat" : "Menüyü aç"}
        aria-expanded={isOpen}
        aria-controls="visitor-mobile-navigation"
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded border border-slate-200 text-[#0a2a5e] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e70b8] xl:hidden"
      >
        {isOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
      </button>

      <nav id="visitor-mobile-navigation" aria-label="Mobil menü" className={`${isOpen ? "block" : "hidden"} absolute inset-x-0 top-full z-50 max-h-[calc(100dvh-5rem)] overflow-y-auto border-t border-slate-200 bg-white px-4 py-3 shadow-lg xl:hidden`}>
          <ul className="mx-auto max-w-[1440px] space-y-1">
            {menuLinks.map((item) => (
              <li key={item.href}>
                <div className="flex min-w-0 items-center gap-2">
                  {item.external ? <a href={item.href} target="_blank" rel="noreferrer" onClick={() => setIsOpen(false)} className="min-w-0 flex-1 rounded px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">{item.label}</a> : <Link href={item.href} onClick={() => setIsOpen(false)} className="min-w-0 flex-1 rounded px-3 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">{item.label}</Link>}
                  {item.items?.length ? <button type="button" aria-label={`${item.label} alt menüsü`} aria-expanded={expandedGroup === item.label} onClick={() => setExpandedGroup((current) => current === item.label ? null : item.label)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-slate-600 hover:bg-slate-100"><ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform ${expandedGroup === item.label ? "rotate-180" : ""}`} /></button> : null}
                </div>
                {item.items?.length && expandedGroup === item.label ? (
                  <ul className="ml-4 border-l border-slate-200 pl-3">
                    {item.items.map((child) => <li key={child.href}>{child.external ? <a href={child.href} target="_blank" rel="noreferrer" onClick={() => setIsOpen(false)} className="block rounded px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50">{child.label}</a> : <Link href={child.href} onClick={() => setIsOpen(false)} className="block rounded px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50">{child.label}</Link>}</li>)}
                  </ul>
                ) : null}
              </li>
            ))}
            {appointmentLink && <li><Link href={appointmentLink.href} onClick={() => setIsOpen(false)} className="mt-2 flex min-h-11 items-center justify-center rounded bg-[#0a3a82] px-4 py-3 text-sm font-bold text-white hover:bg-[#082d64]">{appointmentLink.label}</Link></li>}
          </ul>
      </nav>
    </>
  );
}
