import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { getPublishedBlogPost } from "@/lib/server-data";
import { toSafeBlogHtml } from "@/lib/blog-content-sanitize";
import { canonicalUrl, createPageMetadata, publicImageUrl, serializeJsonLd } from "@/lib/site-seo";

type BlogDetailProps = { params: Promise<{ slug: string }> };

export const instant = false;

async function getPost(slug: string) {
  return getPublishedBlogPost(slug);
}

export async function generateMetadata({ params }: BlogDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Yazı bulunamadı | Afyon Can Diyaliz", robots: { index: false, follow: false } };
  return createPageMetadata({
    title: `${post.title} | Afyon Can Diyaliz`,
    description: post.metaDescription?.trim() || post.excerpt?.trim() || `${post.title} - Afyon Can Diyaliz blog yazısı.`,
    path: `/blog/${encodeURIComponent(post.slug)}`,
    image: post.coverImage || "/images/hero.jpg",
    type: "article",
  });
}

export default async function BlogDetailPage({ params }: BlogDetailProps) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const safeContent = toSafeBlogHtml(post.content);
  const canonical = canonicalUrl(`/blog/${encodeURIComponent(post.slug)}`);
  const imageUrl = post.coverImage
    ? publicImageUrl(post.coverImage)
    : undefined;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.metaDescription?.trim() || post.excerpt?.trim() || `${post.title} - Afyon Can Diyaliz blog yazısı.`,
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    ...(imageUrl ? { image: [imageUrl] } : {}),
    ...(post.publishedAt ? { datePublished: post.publishedAt.toISOString() } : {}),
    dateModified: post.updatedAt.toISOString(),
    publisher: { "@id": `${canonicalUrl("/")}#clinic` },
  };

  return (
    <main className="min-h-screen bg-white px-5 py-10 text-slate-800 sm:py-14 lg:px-8">
      <article className="mx-auto max-w-4xl">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
        <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-bold text-[#0a3a82] transition hover:text-[#1e7fd0]"><ArrowLeft className="h-4 w-4" />Blog yazılarına dön</Link>
        <header className="mt-8">
          <span className="rounded-full bg-[#eaf4fd] px-3 py-1.5 text-xs font-bold text-[#0a3a82]">Sağlık notları</span>
          {post.publishedAt && <time dateTime={post.publishedAt.toISOString()} className="mt-5 flex items-center gap-2 text-sm text-slate-500"><CalendarDays className="h-4 w-4" />{new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(post.publishedAt)}</time>}
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#0a2a5e] sm:text-4xl lg:text-5xl">{post.title}</h1>
          {post.excerpt && <p className="mt-5 text-lg leading-8 text-slate-600">{post.excerpt}</p>}
        </header>
        {post.coverImage && <div className="relative mt-9 aspect-[16/9] overflow-hidden rounded-3xl bg-slate-100"><Image src={post.coverImage} alt={post.title} fill priority unoptimized sizes="(max-width: 896px) 100vw, 896px" className="object-cover" /></div>}
        <div className="prose prose-slate mt-9 max-w-none break-words [overflow-wrap:anywhere] prose-headings:text-[#0a2a5e] prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl prose-a:text-[#0a3a82] prose-a:underline prose-blockquote:border-l-4 prose-blockquote:border-[#1e70b8] prose-blockquote:bg-blue-50 prose-blockquote:px-5 prose-blockquote:py-2 prose-blockquote:text-slate-700 prose-ul:list-disc prose-ul:pl-6 prose-ol:list-decimal prose-ol:pl-6 prose-li:my-1 prose-p:leading-8" dangerouslySetInnerHTML={{ __html: safeContent }} />
        <div className="mt-12 border-t border-slate-200 pt-7"><Link href="/blog" className="inline-flex items-center gap-2 rounded-full bg-[#eaf4fd] px-5 py-3 text-sm font-bold text-[#0a3a82] transition hover:bg-[#dceeff]"><ArrowLeft className="h-4 w-4" />Tüm blog yazıları</Link></div>
      </article>
    </main>
  );
}
