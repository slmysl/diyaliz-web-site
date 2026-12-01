
"use client";

import AdminShell from "../AdminShell";
import BlogContentEditor from "@/components/admin/BlogContentEditor";
import {
  FormEvent,
  ChangeEvent,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  FileText,
  Eye,
  EyeOff,
  RefreshCw,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  CalendarDays,
  Globe,
  FileEdit,
  Upload,
  ExternalLink,
  Sparkles,
  Copy,
} from "lucide-react";

type BlogStatus = "DRAFT" | "PUBLISHED";

type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  metaDescription: string | null;
  content: string;
  coverImage: string | null;
  status: BlogStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type BlogForm = {
  title: string;
  slug: string;
  excerpt: string;
  metaDescription: string;
  content: string;
  coverImage: string;
  status: BlogStatus;
};

type BlogSeo = {
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
};

type BlogAnalysis = {
  seoScore: number;
  contentScore: number;
  overallScore: number;
  summary: string;
  seoChecks: Array<{
    name: string;
    status: "good" | "warning" | "error";
    detail: string;
    recommendation: string;
  }>;
  contentChecks: Array<{
    name: string;
    status: "good" | "warning" | "error";
    detail: string;
    recommendation: string;
  }>;
  healthWarnings: string[];
  improvements: Array<{
    priority: "high" | "medium" | "low";
    area: string;
    problem: string;
    suggestion: string;
  }>;
};

type GenerateBlogResponse = {
  success?: boolean;
  blog?: {
    title: string;
    excerpt: string;
    content: string;
    seoTitle: string;
    metaDescription: string;
    keywords: string[];
  };
  error?: string;
};

const emptyForm: BlogForm = {
  title: "",
  slug: "",
  excerpt: "",
  metaDescription: "",
  content: "",
  coverImage: "",
  status: "DRAFT",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10";

function createSlug(value: string) {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

function formatDate(value: string | null) {
  if (!value) return "Henüz yayımlanmadı";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tarih belirtilmedi";

  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<BlogForm>(emptyForm);

  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiSeo, setAiSeo] = useState<BlogSeo | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<BlogAnalysis | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (search.trim()) params.set("q", search.trim());
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }

      const response = await fetch(
        `/api/admin/blog?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
          headers: { Accept: "application/json" },
        },
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(
          payload.error || "Blog yazıları yüklenemedi.",
        );
      }

      setPosts(payload.posts as BlogPost[]);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Blog yazıları yüklenirken hata oluştu.",
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => void loadPosts(),
      250,
    );

    return () => window.clearTimeout(timer);
  }, [loadPosts]);

  const publishedCount = useMemo(
    () =>
      posts.filter(
        (post) => post.status === "PUBLISHED",
      ).length,
    [posts],
  );

  const draftCount = useMemo(
    () =>
      posts.filter(
        (post) => post.status === "DRAFT",
      ).length,
    [posts],
  );

  function updateForm<K extends keyof BlogForm>(
    key: K,
    value: BlogForm[K],
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function openCreate() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setSlugManuallyEdited(false);
    setAiSeo(null);
    setAnalysis(null);
    setError("");
    setNotice("");
    setModalOpen(true);
  }

  function openEdit(post: BlogPost) {
    setEditingId(post.id);

    setForm({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt ?? "",
      metaDescription: post.metaDescription ?? "",
      content: post.content,
      coverImage: post.coverImage ?? "",
      status: post.status,
    });

    setSlugManuallyEdited(true);
    setAiSeo(null);
    setAnalysis(null);
    setError("");
    setNotice("");
    setModalOpen(true);
  }

  function closeModal() {
    if (
      saving ||
      uploadingImage ||
      aiGenerating ||
      analyzing
    ) {
      return;
    }

    setModalOpen(false);
  }

  function handleTitleChange(value: string) {
    updateForm("title", value);

    if (!slugManuallyEdited) {
      updateForm("slug", createSlug(value));
    }
  }

  function handleSlugChange(value: string) {
    setSlugManuallyEdited(true);
    updateForm("slug", createSlug(value));
  }

  function resetSlug() {
    setSlugManuallyEdited(false);
    updateForm("slug", createSlug(form.title));
  }

  async function generateBlogWithAI() {
    const topic = form.title.trim();

    if (topic.length < 5) {
      setError(
        "Önce Blog başlığı alanına en az 5 karakterlik bir konu yazmalısın.",
      );
      return;
    }

    setAiGenerating(true);
    setError("");
    setNotice("");
    setAiSeo(null);
    setAnalysis(null);

    try {
      const response = await fetch(
        "/api/admin/blog/generate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ topic }),
        },
      );

      const payload =
        (await response.json()) as GenerateBlogResponse;

      if (
        !response.ok ||
        !payload.success ||
        !payload.blog
      ) {
        throw new Error(
          payload.error || "Blog içeriği oluşturulamadı.",
        );
      }

      const blog = payload.blog;

      if (
        !blog.title ||
        !blog.excerpt ||
        !blog.content ||
        !blog.seoTitle ||
        !blog.metaDescription ||
        !Array.isArray(blog.keywords)
      ) {
        throw new Error(
          "Yapay zekâ eksik veya geçersiz içerik döndürdü.",
        );
      }

      updateForm("title", blog.title);
      updateForm("slug", createSlug(blog.title));
      updateForm("excerpt", blog.excerpt);
      updateForm(
        "metaDescription",
        blog.metaDescription.slice(0, 160),
      );
      updateForm("content", blog.content);

      setSlugManuallyEdited(false);

      setAiSeo({
        seoTitle: blog.seoTitle,
        metaDescription: blog.metaDescription.slice(0, 160),
        keywords: blog.keywords,
      });

      setNotice(
        "Yapay zekâ blog yazısını oluşturdu. İçeriği kontrol edip düzenledikten sonra kaydedebilirsin.",
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Yapay zekâ içerik oluştururken hata oluştu.",
      );
    } finally {
      setAiGenerating(false);
    }
  }

  async function analyzeBlogWithAI() {
    if (
      !form.title.trim() ||
      !form.content.trim()
    ) {
      setError(
        "Analiz için blog başlığı ve içeriği gerekli.",
      );
      return;
    }

    setAnalyzing(true);
    setError("");
    setNotice("");
    setAnalysis(null);

    try {
      const response = await fetch(
        "/api/admin/blog/analyze",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            title: form.title,
            slug: form.slug,
            excerpt: form.excerpt,
            content: form.content,
            seoTitle: aiSeo?.seoTitle ?? "",
            metaDescription: form.metaDescription,
            keywords: aiSeo?.keywords ?? [],
          }),
        },
      );

      const payload = await response.json();

      if (
        !response.ok ||
        !payload.success ||
        !payload.analysis
      ) {
        throw new Error(
          payload.error || "Blog analizi yapılamadı.",
        );
      }

      setAnalysis(payload.analysis);
      setNotice(
        "Blog içeriği ve SEO analizi tamamlandı.",
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Analiz sırasında hata oluştu.",
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleImageSelect(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setNotice("");

    if (file.size === 0) {
      setError("Seçtiğin görsel boş.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(
        "Kapak görseli en fazla 5 MB olabilir.",
      );
      event.target.value = "";
      return;
    }

    if (
      ![
        "image/jpeg",
        "image/png",
        "image/webp",
      ].includes(file.type)
    ) {
      setError(
        "Yalnızca JPEG, PNG veya WebP görselleri seçebilirsin.",
      );
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploadingImage(true);

    try {
      const response = await fetch(
        "/api/admin/blog/upload",
        {
          method: "POST",
          body: formData,
        },
      );

      const payload: {
        success?: boolean;
        imageUrl?: string;
        error?: string;
      } = await response.json();

      if (
        !response.ok ||
        !payload.success ||
        typeof payload.imageUrl !== "string" ||
        !payload.imageUrl.startsWith("/uploads/blog/") ||
        !payload.imageUrl.endsWith(".webp")
      ) {
        throw new Error(
          payload.error ||
            "Kapak görseli yüklenemedi veya WebP'ye dönüştürülemedi.",
        );
      }

      updateForm("coverImage", payload.imageUrl);

      setNotice(
        "Kapak görseli yüklendi ve WebP formatına dönüştürüldü.",
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Görsel yüklenirken hata oluştu.",
      );
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  }

  async function submitForm(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    const title = form.title.trim();
    const slug = createSlug(form.slug);
    const metaDescription =
      form.metaDescription.trim();

    if (!title || title.length > 200) {
      setError(
        "Blog başlığı zorunludur ve 200 karakteri aşamaz.",
      );
      setSaving(false);
      return;
    }

    if (!slug) {
      setError(
        "Geçerli bir URL adresi oluşturmalısın.",
      );
      setSaving(false);
      return;
    }

    if (!form.content.trim()) {
      setError(
        "Blog içeriği boş bırakılamaz.",
      );
      setSaving(false);
      return;
    }

    if (form.content.length > 200000) {
      setError("Blog içeriği çok uzun.");
      setSaving(false);
      return;
    }

    if (form.excerpt.length > 500) {
      setError(
        "Kısa açıklama en fazla 500 karakter olabilir.",
      );
      setSaving(false);
      return;
    }

    if (metaDescription.length > 160) {
      setError(
        "Meta açıklaması en fazla 160 karakter olabilir.",
      );
      setSaving(false);
      return;
    }

    const body = {
      title,
      slug,
      excerpt: form.excerpt.trim() || null,
      metaDescription: metaDescription || null,
      content: form.content.trim(),
      coverImage: form.coverImage.trim() || null,
      status: form.status,
    };

    try {
      const response = await fetch(
        editingId
          ? `/api/admin/blog/${encodeURIComponent(editingId)}`
          : "/api/admin/blog",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(body),
        },
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(
          payload.error || "Blog yazısı kaydedilemedi.",
        );
      }

      setModalOpen(false);
      setAiSeo(null);
      setAnalysis(null);

      setNotice(
        editingId
          ? "Blog yazısı başarıyla güncellendi."
          : "Blog yazısı başarıyla oluşturuldu.",
      );

      await loadPosts();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Kaydetme sırasında hata oluştu.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(post: BlogPost) {
    setError("");
    setNotice("");

    const nextStatus: BlogStatus =
      post.status === "PUBLISHED"
        ? "DRAFT"
        : "PUBLISHED";

    try {
      const response = await fetch(
        `/api/admin/blog/${encodeURIComponent(post.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            status: nextStatus,
          }),
        },
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(
          payload.error ||
            "Yayın durumu değiştirilemedi.",
        );
      }

      setNotice(
        nextStatus === "PUBLISHED"
          ? "Blog yazısı yayımlandı."
          : "Blog yazısı taslağa alındı.",
      );

      await loadPosts();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Yayın durumu değiştirilemedi.",
      );
    }
  }

  async function deletePost(post: BlogPost) {
    const confirmed = window.confirm(
      `"${post.title}" başlıklı blog yazısını kalıcı olarak silmek istediğine emin misin? Bu işlem geri alınamaz.`,
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/blog/${encodeURIComponent(post.id)}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const payload = await response.json();

      if (!response.ok || !payload.success) {
        throw new Error(
          payload.error || "Blog yazısı silinemedi.",
        );
      }

      setNotice(
        "Blog yazısı başarıyla silindi.",
      );

      await loadPosts();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Blog yazısı silinemedi.",
      );
    }
  }

  async function copySeoText(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("SEO metni panoya kopyalandı.");
    } catch {
      setError(
        "Panoya kopyalama başarısız oldu.",
      );
    }
  }

  return (
    <AdminShell
      title="Blog Yönetimi"
      description="Blog yazılarını, kapak görsellerini ve yayın durumlarını yönetin."
    >
      <main className="min-h-screen bg-slate-50/80 p-4 text-slate-900 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">
                <FileText size={15} />
                İçerik yönetimi
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-950">
                Blog yazıları
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Kurumsal haberleri, sağlık içeriklerini ve bilgilendirici yazıları buradan yönetin.
              </p>
            </div>

            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-800"
            >
              <Plus size={17} />
              Yeni blog yazısı
            </button>
          </header>

          {notice && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              <CheckCircle2 size={17} />
              {notice}

              <button
                type="button"
                className="ml-auto"
                onClick={() => setNotice("")}
                aria-label="Bildirimi kapat"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {error && !modalOpen && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <AlertCircle size={17} />
              {error}

              <button
                type="button"
                className="ml-auto"
                onClick={() => setError("")}
                aria-label="Hatayı kapat"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <section className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Filtrelenen yazı"
              value={posts.length}
              icon={<FileText size={19} />}
            />

            <StatCard
              label="Yayında"
              value={publishedCount}
              icon={<Globe size={19} />}
            />

            <StatCard
              label="Taslak"
              value={draftCount}
              icon={<FileEdit size={19} />}
            />
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  size={17}
                />

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  className={`${inputClass} pl-10`}
                  placeholder="Başlık, açıklama veya içerikte ara..."
                />
              </div>

              <div className="flex gap-2">
                <select
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value)
                  }
                  className={`${inputClass} sm:w-44`}
                >
                  <option value="all">Tüm yazılar</option>
                  <option value="PUBLISHED">Yayında</option>
                  <option value="DRAFT">Taslak</option>
                </select>

                <button
                  type="button"
                  onClick={() => void loadPosts()}
                  title="Yenile"
                  className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 px-3 text-slate-600 hover:bg-slate-50"
                >
                  <RefreshCw
                    size={17}
                    className={
                      loading ? "animate-spin" : ""
                    }
                  />
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
                <RefreshCw
                  className="animate-spin"
                  size={18}
                />
                Blog yazıları yükleniyor...
              </div>
            ) : posts.length === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
                <div className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-500">
                  <FileText size={28} />
                </div>

                <h2 className="font-semibold text-slate-900">
                  Blog yazısı bulunamadı
                </h2>

                <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">
                  Arama veya filtreyi değiştirebilir ya da ilk blog yazısını oluşturabilirsin.
                </p>

                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50"
                >
                  <Plus size={16} />
                  Blog yazısı oluştur
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {posts.map((post) => (
                  <article
                    key={post.id}
                    className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:px-5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-slate-400">
                        {post.coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImageIcon size={25} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate font-semibold text-slate-950">
                            {post.title}
                          </h2>

                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              post.status === "PUBLISHED"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {post.status === "PUBLISHED"
                              ? "Yayında"
                              : "Taslak"}
                          </span>
                        </div>

                        <p className="mt-1 line-clamp-2 text-sm text-slate-600">
                          {post.excerpt ||
                            "Kısa açıklama eklenmemiş."}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={13} />
                            {formatDate(post.updatedAt)}
                          </span>

                          <span className="truncate">
                            /blog/{post.slug}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          void togglePublished(post)
                        }
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-800"
                      >
                        {post.status === "PUBLISHED" ? (
                          <EyeOff size={15} />
                        ) : (
                          <Eye size={15} />
                        )}

                        {post.status === "PUBLISHED"
                          ? "Taslağa al"
                          : "Yayımla"}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEdit(post)}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil size={15} />
                        Düzenle
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void deletePost(post)
                        }
                        aria-label={`${post.title} yazısını sil`}
                        className="inline-flex items-center justify-center rounded-lg border border-rose-100 p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <footer className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
              Gösterilen kayıtlar seçili arama ve yayın filtresine göredir.
            </footer>
          </section>
        </div>

        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget &&
                !saving &&
                !uploadingImage &&
                !aiGenerating &&
                !analyzing
              ) {
                setModalOpen(false);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="blog-modal-title"
              className="my-auto max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            >
              <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
                    İçerik yönetimi
                  </p>

                  <h2
                    id="blog-modal-title"
                    className="mt-1 text-xl font-bold text-slate-950"
                  >
                    {editingId
                      ? "Blog yazısını düzenle"
                      : "Yeni blog yazısı oluştur"}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={
                    saving ||
                    uploadingImage ||
                    aiGenerating ||
                    analyzing
                  }
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                  aria-label="Pencereyi kapat"
                >
                  <X size={19} />
                </button>
              </header>

              <form
                onSubmit={submitForm}
                className="space-y-6 p-5 sm:p-6"
              >
                <section className="overflow-hidden rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50 via-white to-slate-50">
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-cyan-700 p-3 text-white shadow-sm">
                          <Sparkles size={22} />
                        </div>

                        <div>
                          <h3 className="font-bold text-slate-950">
                            Yapay Zekâ Blog İçerik Asistanı
                          </h3>

                          <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">
                            Blog konusunu başlık alanına yaz. Yapay zekâ senin için SEO uyumlu başlık, açıklama ve kapsamlı blog içeriği hazırlasın.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          void generateBlogWithAI()
                        }
                        disabled={
                          aiGenerating ||
                          saving ||
                          uploadingImage
                        }
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-800 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-cyan-900 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {aiGenerating ? (
                          <RefreshCw
                            size={17}
                            className="animate-spin"
                          />
                        ) : (
                          <Sparkles size={17} />
                        )}

                        {aiGenerating
                          ? "İçerik hazırlanıyor..."
                          : "SEO Uyumlu Blog Yazısı Oluştur"}
                      </button>
                    </div>

                    {aiGenerating && (
                      <div className="mt-4 rounded-xl border border-cyan-100 bg-white p-3 text-sm text-cyan-800">
                        Yapay zekâ içeriği hazırlıyor. Bu işlem biraz zaman alabilir.
                      </div>
                    )}
                  </div>
                </section>

                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      void analyzeBlogWithAI()
                    }
                    disabled={
                      analyzing ||
                      aiGenerating ||
                      saving ||
                      uploadingImage
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white px-5 py-3 text-sm font-bold text-violet-800 transition hover:bg-violet-50 disabled:opacity-50"
                  >
                    {analyzing ? (
                      <RefreshCw
                        size={17}
                        className="animate-spin"
                      />
                    ) : (
                      <Eye size={17} />
                    )}

                    {analyzing
                      ? "İçerik analiz ediliyor..."
                      : "İçeriği ve SEO'yu Analiz Et"}
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
                  >
                    {error}
                  </div>
                )}

                {notice && (
                  <div
                    role="status"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700"
                  >
                    {notice}
                  </div>
                )}

                <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
                  <div className="space-y-5">
                    <Field label="Blog başlığı *">
                      <input
                        required
                        maxLength={200}
                        value={form.title}
                        onChange={(event) =>
                          handleTitleChange(
                            event.target.value,
                          )
                        }
                        className={inputClass}
                        placeholder="Örn. Böbrek Sağlığını Korumak İçin 7 Öneri"
                      />

                      <p className="mt-1 text-right text-xs text-slate-400">
                        {form.title.length}/200
                      </p>
                    </Field>

                    <Field label="URL adresi (Slug) *">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          required
                          maxLength={180}
                          value={form.slug}
                          onChange={(event) =>
                            handleSlugChange(
                              event.target.value,
                            )
                          }
                          className={inputClass}
                          placeholder="blog-yazisi-url"
                        />

                        <button
                          type="button"
                          onClick={resetSlug}
                          className="shrink-0 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Başlıktan üret
                        </button>
                      </div>

                      <p className="mt-1 break-all text-xs text-slate-400">
                        Önizleme: /blog/{form.slug || "blog-yazisi"}
                      </p>
                    </Field>

                    <Field label="Kısa açıklama">
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={form.excerpt}
                        onChange={(event) =>
                          updateForm(
                            "excerpt",
                            event.target.value,
                          )
                        }
                        className={`${inputClass} resize-y`}
                        placeholder="Blog yazısının kısa açıklamasını girin..."
                      />

                      <p className="mt-1 text-right text-xs text-slate-400">
                        {form.excerpt.length}/500
                      </p>
                    </Field>

                    <Field label="SEO Meta Açıklaması">
                      <textarea
                        rows={3}
                        maxLength={160}
                        value={form.metaDescription}
                        onChange={(event) =>
                          updateForm(
                            "metaDescription",
                            event.target.value.slice(0, 160),
                          )
                        }
                        className={`${inputClass} resize-y`}
                        placeholder="Arama motorlarında görünecek kısa açıklamayı yazın..."
                      />

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-400">
                          Arama motorları için açıklama. Önerilen uzunluk 150-160 karakterdir.
                        </p>

                        <span
                          className={`shrink-0 text-xs font-medium ${
                            form.metaDescription.length >= 140
                              ? "text-emerald-600"
                              : "text-slate-400"
                          }`}
                        >
                          {form.metaDescription.length}/160
                        </span>
                      </div>
                    </Field>

                    <Field label="Blog içeriği *">
                      <BlogContentEditor
                        value={form.content}
                        disabled={saving || uploadingImage || aiGenerating || analyzing}
                        onChange={(content) => {
                          updateForm("content", content);
                          setAnalysis(null);
                        }}
                      />

                      <p className="mt-1 text-right text-xs text-slate-400">
                        {form.content.length}/200000 karakter
                      </p>
                    </Field>
                  </div>

                  <aside className="space-y-5">
                    <section className="rounded-2xl border border-slate-200 p-4">
                      <h3 className="mb-3 text-sm font-bold text-slate-800">
                        Yayın ayarları
                      </h3>

                      <Field label="Yayın durumu">
                        <select
                          value={form.status}
                          onChange={(event) =>
                            updateForm(
                              "status",
                              event.target.value as BlogStatus,
                            )
                          }
                          className={inputClass}
                        >
                          <option value="DRAFT">Taslak</option>
                          <option value="PUBLISHED">Yayında</option>
                        </select>
                      </Field>

                      <p className="mt-3 text-xs leading-5 text-slate-500">
                        Taslak yazılar herkese açık blog alanında gösterilmemelidir. Yayınlanan yazılar ziyaretçiler tarafından görüntülenebilir.
                      </p>
                    </section>

                    <section className="rounded-2xl border border-slate-200 p-4">
                      <h3 className="mb-3 text-sm font-bold text-slate-800">
                        Kapak görseli
                      </h3>

                      {form.coverImage ? (
                        <div className="mb-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={form.coverImage}
                            alt="Blog kapak görseli"
                            className="aspect-[4/3] w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="mb-3 flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
                          <div className="text-center">
                            <ImageIcon
                              size={30}
                              className="mx-auto"
                            />

                            <p className="mt-2 text-xs">
                              Henüz görsel seçilmedi
                            </p>
                          </div>
                        </div>
                      )}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={
                          uploadingImage || saving
                        }
                        onChange={handleImageSelect}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          fileInputRef.current?.click()
                        }
                        disabled={
                          uploadingImage || saving
                        }
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-3 py-3 text-sm font-semibold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {uploadingImage ? (
                          <RefreshCw
                            size={16}
                            className="animate-spin"
                          />
                        ) : (
                          <Upload size={16} />
                        )}

                        {uploadingImage
                          ? "Görsel yükleniyor..."
                          : "Görsel seç ve yükle"}
                      </button>

                      {form.coverImage && (
                        <button
                          type="button"
                          disabled={
                            uploadingImage || saving
                          }
                          onClick={() =>
                            updateForm("coverImage", "")
                          }
                          className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                          Görseli kaldır
                        </button>
                      )}

                      <p className="mt-3 text-xs leading-5 text-slate-500">
                        JPEG, PNG veya WebP. En fazla 5 MB. Görsel sunucuda WebP formatına dönüştürülür.
                      </p>

                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <label className="mb-2 block text-xs font-medium text-slate-600">
                          Veya görsel adresini gir
                        </label>

                        <input
                          type="text"
                          maxLength={2000}
                          value={form.coverImage}
                          onChange={(event) =>
                            updateForm(
                              "coverImage",
                              event.target.value,
                            )
                          }
                          className={inputClass}
                          placeholder="/uploads/blog/gorsel.webp"
                          disabled={uploadingImage}
                        />
                      </div>
                    </section>

                    <div className="rounded-xl border border-cyan-100 bg-cyan-50/60 p-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-cyan-900">
                        <ExternalLink size={14} />
                        SEO URL önizlemesi
                      </div>

                      <p className="mt-2 break-all text-xs leading-5 text-cyan-800">
                        /blog/{form.slug || "blog-yazisi"}
                      </p>
                    </div>

                    {aiSeo && (
                      <section className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
                        <div className="flex items-center gap-2">
                          <Sparkles
                            size={16}
                            className="text-violet-700"
                          />

                          <h3 className="text-sm font-bold text-violet-950">
                            SEO önerileri
                          </h3>
                        </div>

                        <div>
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-700">
                              SEO başlığı
                            </p>

                            <button
                              type="button"
                              onClick={() =>
                                void copySeoText(
                                  aiSeo.seoTitle,
                                )
                              }
                              className="text-violet-700 hover:text-violet-900"
                              title="SEO başlığını kopyala"
                            >
                              <Copy size={14} />
                            </button>
                          </div>

                          <p className="break-words text-xs leading-5 text-slate-700">
                            {aiSeo.seoTitle}
                          </p>
                        </div>

                        <div className="border-t border-violet-100 pt-3">
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-700">
                              Meta açıklaması
                            </p>

                            <button
                              type="button"
                              onClick={() =>
                                void copySeoText(
                                  form.metaDescription ||
                                    aiSeo.metaDescription,
                                )
                              }
                              className="text-violet-700 hover:text-violet-900"
                              title="Meta açıklamasını kopyala"
                            >
                              <Copy size={14} />
                            </button>
                          </div>

                          <p className="break-words text-xs leading-5 text-slate-700">
                            {form.metaDescription ||
                              aiSeo.metaDescription}
                          </p>
                        </div>

                        <div className="border-t border-violet-100 pt-3">
                          <p className="mb-2 text-xs font-semibold text-slate-700">
                            Anahtar kelimeler
                          </p>

                          <div className="flex flex-wrap gap-1.5">
                            {aiSeo.keywords.map(
                              (keyword, index) => (
                                <span
                                  key={`${keyword}-${index}`}
                                  className="rounded-full border border-violet-200 bg-white px-2 py-1 text-[11px] text-violet-800"
                                >
                                  {keyword}
                                </span>
                              ),
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              void copySeoText(
                                aiSeo.keywords.join(", "),
                              )
                            }
                            className="mt-2 text-xs font-semibold text-violet-700 hover:text-violet-900"
                          >
                            Anahtar kelimeleri kopyala
                          </button>
                        </div>

                        <p className="border-t border-violet-100 pt-3 text-[11px] leading-5 text-violet-800">
                          SEO başlığı ve anahtar kelimeler yapay zekâ önerisi olarak gösterilir. Meta açıklaması ise düzenlenebilir ve blog kaydedildiğinde veritabanına kaydedilir.
                        </p>
                      </section>
                    )}
                  </aside>
                </div>

                {analysis && (
                  <section className="space-y-4 rounded-2xl border border-violet-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-950">
                          Yapay Zekâ İçerik ve SEO Analizi
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          Blog içeriğinin editöryal değerlendirmesi
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setAnalysis(null)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                        aria-label="Analiz panelini kapat"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      {[
                        {
                          label: "Genel puan",
                          score: analysis.overallScore,
                        },
                        {
                          label: "SEO puanı",
                          score: analysis.seoScore,
                        },
                        {
                          label: "İçerik kalitesi",
                          score: analysis.contentScore,
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl bg-slate-50 p-4"
                        >
                          <p className="text-sm text-slate-500">
                            {item.label}
                          </p>

                          <p className="mt-2 text-3xl font-bold text-slate-950">
                            {item.score}
                            <span className="text-base text-slate-400">
                              /100
                            </span>
                          </p>

                          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-cyan-700"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, item.score),
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-slate-200 p-4">
                      <h4 className="font-semibold text-slate-900">
                        Genel değerlendirme
                      </h4>

                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {analysis.summary}
                      </p>
                    </div>

                    {[
                      {
                        title: "SEO kontrolleri",
                        items: analysis.seoChecks,
                      },
                      {
                        title: "İçerik kalite kontrolleri",
                        items: analysis.contentChecks,
                      },
                    ].map((group) => (
                      <div
                        key={group.title}
                        className="space-y-3"
                      >
                        <h4 className="font-semibold text-slate-900">
                          {group.title}
                        </h4>

                        {group.items.map((item, index) => (
                          <div
                            key={`${item.name}-${index}`}
                            className="rounded-xl border border-slate-200 p-3"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${
                                  item.status === "good"
                                    ? "bg-emerald-500"
                                    : item.status === "warning"
                                      ? "bg-amber-500"
                                      : "bg-rose-500"
                                }`}
                              />

                              <p className="text-sm font-semibold text-slate-800">
                                {item.name}
                              </p>
                            </div>

                            <p className="mt-2 text-sm text-slate-600">
                              {item.detail}
                            </p>

                            {item.recommendation && (
                              <p className="mt-2 text-xs leading-5 text-cyan-800">
                                Öneri: {item.recommendation}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}

                    {analysis.healthWarnings.length > 0 && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <h4 className="font-semibold text-amber-900">
                          Sağlık içeriği için dikkat edilmesi gerekenler
                        </h4>

                        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-amber-900">
                          {analysis.healthWarnings.map(
                            (warning, index) => (
                              <li key={index}>
                                {warning}
                              </li>
                            ),
                          )}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-3">
                      <h4 className="font-semibold text-slate-900">
                        İyileştirme önerileri
                      </h4>

                      {analysis.improvements.map(
                        (item, index) => (
                          <div
                            key={`${item.area}-${index}`}
                            className="rounded-xl border border-slate-200 p-4"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-slate-900">
                                {item.area}
                              </span>

                              <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-600">
                                {item.priority === "high"
                                  ? "Öncelikli"
                                  : item.priority === "medium"
                                    ? "Orta"
                                    : "Düşük"}
                              </span>
                            </div>

                            <p className="mt-2 text-sm text-slate-600">
                              {item.problem}
                            </p>

                            <p className="mt-2 text-sm font-medium text-cyan-800">
                              Öneri: {item.suggestion}
                            </p>
                          </div>
                        ),
                      )}
                    </div>

                    <p className="border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
                      Bu puanlar editöryal değerlendirmedir; Google sıralama puanı değildir. Sağlık içerikleri yayımlanmadan önce yetkili sağlık profesyoneli tarafından doğrulanmalıdır. Analiz otomatik olarak içeriği değiştirmez.
                    </p>
                  </section>
                )}

                <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={
                      saving ||
                      uploadingImage ||
                      aiGenerating ||
                      analyzing
                    }
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Vazgeç
                  </button>

                  <button
                    type="submit"
                    disabled={
                      saving ||
                      uploadingImage ||
                      aiGenerating ||
                      analyzing
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving && (
                      <RefreshCw
                        className="animate-spin"
                        size={16}
                      />
                    )}

                    {saving
                      ? "Kaydediliyor..."
                      : editingId
                        ? "Değişiklikleri kaydet"
                        : "Blog yazısını oluştur"}
                  </button>
                </footer>
              </form>
            </section>
          </div>
        )}
      </main>
    </AdminShell>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {label}
        </p>

        <span className="rounded-xl bg-cyan-50 p-2.5 text-cyan-800">
          {icon}
        </span>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-950">
        {value}
      </p>
    </div>
  );
}
