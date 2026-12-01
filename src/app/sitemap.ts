import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getPublishedBlogPosts } from "@/lib/server-data";
import { canonicalUrl } from "@/lib/site-seo";

const publicPaths = [
  "/",
  "/hakkimizda",
  "/misyon-vizyon",
  "/amac-ve-hedefler",
  "/kurumsal-faaliyet-semasi",
  "/organizasyon-semasi",
  "/doktorlar",
  "/merkezlerimiz",
  "/galeri",
  "/blog",
  "/sikca-sorulan-sorular",
  "/iletisim",
  "/randevu-al",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const staticPages: MetadataRoute.Sitemap = publicPaths.map((path) => ({
    url: canonicalUrl(path),
  }));

  let publishedPosts: Array<{ slug: string; updatedAt: Date }> = [];
  try {
    publishedPosts = await getPublishedBlogPosts();
  } catch (error) {
    console.error("Published blog sitemap entries could not be loaded:", error);
  }

  return [
    ...staticPages,
    ...publishedPosts.map(({ slug, updatedAt }) => ({
      url: canonicalUrl(`/blog/${encodeURIComponent(slug)}`),
      lastModified: updatedAt,
    })),
  ];
}
