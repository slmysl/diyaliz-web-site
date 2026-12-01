import type { Metadata } from "next";
import localFont from "next/font/local";
import { canonicalUrl, SITE_ORIGIN } from "@/lib/site-seo";
import "./globals.css";

const geistSansLatin = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2",
  variable: "--font-geist-sans-latin",
  adjustFontFallback: false,
});

const geistSansExt = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-latin-ext.woff2",
  variable: "--font-geist-sans-ext",
  adjustFontFallback: false,
});

const geistMonoLatin = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-mono-latin.woff2",
  variable: "--font-geist-mono-latin",
  adjustFontFallback: false,
});

const geistMonoExt = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-mono-latin-ext.woff2",
  variable: "--font-geist-mono-ext",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: "Afyon Can Diyaliz | Güvenli ve Konforlu Diyaliz",
  description: "Afyon Can Diyaliz'de hasta odaklı, güvenli ve konforlu diyaliz hizmetleri.",
  alternates: { canonical: canonicalUrl("/") },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Afyon Can Diyaliz | Güvenli ve Konforlu Diyaliz",
    description: "Afyon Can Diyaliz'de hasta odaklı, güvenli ve konforlu diyaliz hizmetleri.",
    url: canonicalUrl("/"),
    siteName: "Afyon Can Diyaliz",
    locale: "tr_TR",
    type: "website",
    images: [{ url: "/images/hero.jpg", alt: "Afyon Can Diyaliz sağlık merkezi" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Afyon Can Diyaliz | Güvenli ve Konforlu Diyaliz",
    description: "Afyon Can Diyaliz'de hasta odaklı, güvenli ve konforlu diyaliz hizmetleri.",
    images: ["/images/hero.jpg"],
  },
  icons: {
    icon: [{ url: "/favicon.ico", type: "image/x-icon", sizes: "64x64" }],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr-TR"
      className={`${geistSansLatin.variable} ${geistSansExt.variable} ${geistMonoLatin.variable} ${geistMonoExt.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
