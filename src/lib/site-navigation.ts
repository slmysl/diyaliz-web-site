export type SiteNavigationLink = {
  label: string;
  href: string;
  items?: SiteNavigationLink[];
  external?: boolean;
};

export const siteNavigation: SiteNavigationLink[] = [
  { label: "ANASAYFA", href: "/" },
  {
    label: "KURUMSAL",
    href: "/hakkimizda",
    items: [
      { label: "Hakkımızda", href: "/hakkimizda" },
      { label: "Misyon ve Vizyon", href: "/misyon-vizyon" },
      { label: "Amaç ve Hedefler", href: "/amac-ve-hedefler" },
      { label: "Kurumsal Faaliyet Şeması", href: "/kurumsal-faaliyet-semasi" },
      { label: "Organizasyon Şeması", href: "/organizasyon-semasi" },
    ],
  },
  { label: "DOKTORLARIMIZ", href: "/doktorlar" },
  {
    label: "MERKEZLERİMİZ",
    href: "/merkezlerimiz",
    items: [
      {
        label: "Afyon Diyaliz",
        href: "https://www.afyondiyaliz.com/",
        external: true,
      },
      {
        label: "Sandıklı Diyaliz",
        href: "https://sandiklidiyaliz.com/",
        external: true,
      },
    ],
  },
  { label: "GALERİ", href: "/galeri" },
  { label: "BLOG", href: "/blog" },
  { label: "İLETİŞİM", href: "/iletisim" },
  { label: "Randevu Al", href: "/randevu-al" },
];
