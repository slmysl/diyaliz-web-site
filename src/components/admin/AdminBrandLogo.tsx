"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { readAdminBrand } from "@/lib/admin-brand";

type AdminBrandLogoProps = {
  className?: string;
  href?: string;
};

export default function AdminBrandLogo({
  className = "w-[190px]",
  href,
}: AdminBrandLogoProps) {
  const [brand] = useState(readAdminBrand);
  const image = (
    <Image
      src={brand.logoUrl}
      alt={brand.siteName}
      width={350}
      height={60}
      sizes="(max-width: 639px) 170px, 220px"
      className={`h-auto max-h-14 max-w-full object-contain ${className}`}
    />
  );

  if (!href) return image;

  return (
    <Link href={href} aria-label="Admin ana sayfası" className="inline-flex max-w-full">
      {image}
    </Link>
  );
}
