import { prisma } from "@/lib/prisma";
import { fetchLaravelApiJson, LaravelApiError } from "@/lib/laravel-api-fetch";

export type PublicSiteSettings = {
  siteName: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  mapUrl: string | null;
  workingHours: string | null;
};

export type PublicDoctor = {
  id: string;
  name: string;
  title: string;
  specialty: string | null;
  bio: string | null;
  imageUrl: string | null;
};

export type PublicGalleryImage = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  altText: string | null;
};

export type PublicFaq = { id: string; question: string; answer: string };

export type PublicBlogSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImage: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
  metaDescription?: string | null;
};

export type PublicBlogPost = PublicBlogSummary & { content: string };

type ApiEnvelope<T> = { success: boolean } & T;

function ensureSuccess<T>(payload: ApiEnvelope<T> | null, key: keyof T): T[keyof T] {
  if (!payload || payload.success !== true || !(key in payload)) {
    throw new Error("Laravel API returned an invalid public content response.");
  }

  return payload[key];
}

function dateValue(value: Date | string | null): Date | null {
  if (value === null || value instanceof Date) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Laravel API returned an invalid date value.");
  }
  return parsed;
}

export async function getPublicSiteSettings(): Promise<PublicSiteSettings | null> {
  const payload = await fetchLaravelApiJson<ApiEnvelope<{ settings: PublicSiteSettings | null }>>(
    "/api/site-settings",
  );
  if (payload) return ensureSuccess(payload, "settings");

  return prisma.siteSettings.findUnique({
    where: { id: "main" },
    select: { siteName: true, phone: true, email: true, address: true, mapUrl: true, workingHours: true },
  });
}

export async function getPublishedDoctors(limit?: number): Promise<PublicDoctor[]> {
  const payload = await fetchLaravelApiJson<ApiEnvelope<{ doctors: PublicDoctor[] }>>("/api/doctors");
  if (payload) {
    const doctors = ensureSuccess(payload, "doctors");
    if (!Array.isArray(doctors)) throw new Error("Laravel API returned an invalid doctor list.");
    return limit === undefined ? doctors : doctors.slice(0, limit);
  }

  return prisma.doctor.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    ...(limit === undefined ? {} : { take: limit }),
    select: { id: true, name: true, title: true, specialty: true, bio: true, imageUrl: true },
  });
}

export async function getPublishedGallery(limit?: number): Promise<PublicGalleryImage[]> {
  const payload = await fetchLaravelApiJson<ApiEnvelope<{ images: PublicGalleryImage[] }>>("/api/gallery");
  if (payload) {
    const images = ensureSuccess(payload, "images");
    if (!Array.isArray(images)) throw new Error("Laravel API returned an invalid gallery list.");
    return limit === undefined ? images : images.slice(0, limit);
  }

  return prisma.galleryImage.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    ...(limit === undefined ? {} : { take: limit }),
    select: { id: true, title: true, description: true, imageUrl: true, altText: true },
  });
}

export async function getPublishedFaqs(limit?: number): Promise<PublicFaq[]> {
  const payload = await fetchLaravelApiJson<ApiEnvelope<{ faqs: PublicFaq[] }>>("/api/faq");
  if (payload) {
    const faqs = ensureSuccess(payload, "faqs");
    if (!Array.isArray(faqs)) throw new Error("Laravel API returned an invalid FAQ list.");
    return limit === undefined ? faqs : faqs.slice(0, limit);
  }

  return prisma.fAQ.findMany({
    where: { isPublished: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    ...(limit === undefined ? {} : { take: limit }),
    select: { id: true, question: true, answer: true },
  });
}

export async function getPublishedBlogPosts(limit?: number): Promise<PublicBlogSummary[]> {
  const payload = await fetchLaravelApiJson<ApiEnvelope<{ posts: PublicBlogSummary[] }>>("/api/blog");
  if (payload) {
    const posts = ensureSuccess(payload, "posts");
    if (!Array.isArray(posts)) throw new Error("Laravel API returned an invalid blog list.");
    return (limit === undefined ? posts : posts.slice(0, limit)).map((post) => ({
      ...post,
      publishedAt: dateValue(post.publishedAt),
      updatedAt: dateValue(post.updatedAt) ?? new Date(0),
    }));
  }

  return prisma.blogPost.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    ...(limit === undefined ? {} : { take: limit }),
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      coverImage: true,
      publishedAt: true,
      updatedAt: true,
      metaDescription: true,
    },
  });
}

export async function getPublishedBlogPost(slug: string): Promise<PublicBlogPost | null> {
  let payload: ApiEnvelope<{ post: PublicBlogPost }> | null;
  try {
    payload = await fetchLaravelApiJson<ApiEnvelope<{ post: PublicBlogPost }>>(
      `/api/blog/${encodeURIComponent(slug)}`,
    );
  } catch (error) {
    if (error instanceof LaravelApiError && error.status === 404) return null;
    throw error;
  }
  if (payload) {
    const post = ensureSuccess(payload, "post");
    return {
      ...post,
      publishedAt: dateValue(post.publishedAt),
      updatedAt: dateValue(post.updatedAt) ?? new Date(0),
    };
  }

  return prisma.blogPost.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      title: true,
      slug: true,
      excerpt: true,
      content: true,
      coverImage: true,
      publishedAt: true,
      updatedAt: true,
      metaDescription: true,
      id: true,
    },
  });
}
