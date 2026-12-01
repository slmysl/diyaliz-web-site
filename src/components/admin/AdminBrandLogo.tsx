"use client";

import Image from "next/image";
import Link from "next/link";

type AdminBrandLogoProps = {
  className?: string;
  href?: string;
};

export default function AdminBrandLogo({
  className = "w-[190px]",
  href,
}: AdminBrandLogoProps) {
  const image = (
    <Image
      src="/images/afyoncan-logo.png"
      alt="Afyoncan Diyaliz Merkezi"
      width={350}
      height={60}
      sizes="(max-width: 639px) 170px, 220px"
      className={`h-auto max-w-full object-contain ${className}`}
    />
  );

  if (!href) return image;

  return (
    <Link href={href} aria-label="Admin ana sayfası" className="inline-flex max-w-full">
      {image}
    </Link>
  );
}
