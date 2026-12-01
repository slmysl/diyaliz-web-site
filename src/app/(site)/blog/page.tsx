import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { getPublishedBlogPosts } from "@/lib/server-data";
import { createPageMetadata } from "@/lib/site-seo";

export const instant = false;

export const metadata: Metadata = createPageMetadata({
  title: "Blog | Afyon Can Diyaliz",
  description: "Afyon Can Diyaliz tarafından yayımlanan bilgilendirme yazıları.",
  path: "/blog",
});

export default async function BlogPage() {
  const posts = await getPublishedBlogPosts();
  return (
    <main className="min-h-screen bg-white text-slate-800">
      <section className="bg-gradient-to-br from-[#eff7ff] via-white to-[#f4f8fc] px-5 py-12 sm:py-14 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1e7fd0]">Sağlık notları</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-5xl">Blog</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
            Merkezimiz tarafından yayınlanan bilgilendirme yazılarını keşfedin.
          </p>
        </div>
      </section>

      <section className="px-5 py-10 sm:py-12 lg:px-8">
        <div className="mx-auto max-w-7xl">
          {posts.length ? (
            <div className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post, index) => (
                <article key={post.id} className="group flex h-[25rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md hover:shadow-blue-950/10">
                  <Link href={`/blog/${post.slug}`} aria-label={`${post.title} yazısını oku`} className="flex min-h-0 flex-1 flex-col">
                    <div className="relative aspect-[2/1] w-full shrink-0 bg-gradient-to-br from-[#0a3a82] to-[#1e7fd0]">
                      {post.coverImage ? (
                        <Image src={post.coverImage} alt={post.title} fill unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover transition duration-500 group-hover:scale-[1.02]" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-white/90"><BookOpen className="h-8 w-8" strokeWidth={1.3} /></div>
                      )}
                      {index === 0 && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#0a3a82] shadow-sm">Öne çıkan</span>}
                    </div>
                    <div className="flex min-h-0 flex-1 flex-col p-3.5">
                      <div className="flex min-w-0 shrink-0 items-center justify-between gap-2">
                        <span className="shrink-0 text-[11px] font-bold text-[#1e7fd0]">Sağlık notları</span>
                        {post.publishedAt && <time dateTime={post.publishedAt.toISOString()} className="truncate text-[11px] text-slate-500">{new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium" }).format(post.publishedAt)}</time>}
                      </div>
                      <h2 className="mt-2 line-clamp-2 min-h-10 shrink-0 break-words text-base font-bold leading-5 text-[#0a2a5e]">{post.title}</h2>
                      <p className="mt-1.5 line-clamp-3 break-words text-sm leading-5 text-slate-600">{post.excerpt || ""}</p>
                      <span className="mt-auto inline-flex shrink-0 items-center gap-1.5 pt-3 text-xs font-bold text-[#1e7fd0]">Devamını Oku <ArrowRight className="h-3.5 w-3.5" /></span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-[#f8fbfe] px-6 py-16 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-[#1e7fd0]" strokeWidth={1.5} />
              <h2 className="mt-4 text-xl font-bold text-[#0a2a5e]">Henüz yayınlanmış yazı bulunmuyor</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">Yeni bilgilendirme yazıları yayınlandığında bu alanda görüntülenecektir.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
