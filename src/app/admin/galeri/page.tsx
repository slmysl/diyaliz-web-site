
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Images,
  Plus,
  Search,
  Upload,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  Save,
  Loader2,
  ImagePlus,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import AdminShell from "../AdminShell";

type GalleryImage = {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
  altText: string | null;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};

type GalleryForm = {
  title: string;
  description: string;
  imageUrl: string;
  altText: string;
  sortOrder: string;
  isPublished: boolean;
};

const emptyForm: GalleryForm = {
  title: "",
  description: "",
  imageUrl: "",
  altText: "",
  sortOrder: "0",
  isPublished: true,
};

export default function AdminGalleryPage() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft"
  >("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<GalleryForm>(emptyForm);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadImages = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/gallery", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Galeri kayıtları alınamadı.");
      }

      setImages(data.images ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Bir hata oluştu."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // İlk yüklemeyi effect içinde doğrudan ve asenkron yapıyoruz.
  // Böylece React Hooks lint kuralının effect içinden setState çağrısı uyarısı oluşmaz.
  useEffect(() => {
    let isActive = true;

    async function fetchInitialImages() {
      try {
        const response = await fetch("/api/admin/gallery", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Galeri kayıtları alınamadı.");
        }

        if (isActive) {
          setImages(data.images ?? []);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error ? err.message : "Bir hata oluştu."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    void fetchInitialImages();

    return () => {
      isActive = false;
    };
  }, []);

  const publishedCount = images.filter(
    (image) => image.isPublished
  ).length;

  const draftCount = images.length - publishedCount;

  const filteredImages = images.filter((image) => {
    const matchesSearch =
      image.title.toLocaleLowerCase("tr").includes(
        search.toLocaleLowerCase("tr")
      ) ||
      (image.description ?? "")
        .toLocaleLowerCase("tr")
        .includes(search.toLocaleLowerCase("tr"));

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "published" && image.isPublished) ||
      (statusFilter === "draft" && !image.isPublished);

    return matchesSearch && matchesStatus;
  });

  function openCreateModal() {
    setEditingId(null);
    setForm(emptyForm);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    setSelectedFile(null);
    setMessage("");
    setError("");
    setModalOpen(true);
  }

  function openEditModal(image: GalleryImage) {
    setEditingId(image.id);
    setForm({
      title: image.title,
      description: image.description ?? "",
      imageUrl: image.imageUrl,
      altText: image.altText ?? "",
      sortOrder: String(image.sortOrder),
      isPublished: image.isPublished,
    });

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    setSelectedFile(null);
    setMessage("");
    setError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving || uploading) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    setSelectedFile(null);
    setError("");
  }

  function updateForm<K extends keyof GalleryForm>(
    key: K,
    value: GalleryForm[K]
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function uploadImage(): Promise<string> {
    if (!selectedFile) {
      return form.imageUrl;
    }

    const uploadForm = new FormData();
    uploadForm.append("file", selectedFile);

    const response = await fetch("/api/admin/gallery/upload", {
      method: "POST",
      body: uploadForm,
    });

    const data = await response.json();

    if (!response.ok || !data.success || !data.imageUrl) {
      throw new Error(data.error || "Görsel yüklenemedi.");
    }

    return data.imageUrl;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (!form.title.trim()) {
        throw new Error("Görsel başlığı zorunludur.");
      }

      if (!selectedFile && !form.imageUrl) {
        throw new Error("Lütfen bir görsel seç.");
      }

      let imageUrl = form.imageUrl;

      if (selectedFile) {
        setUploading(true);
        imageUrl = await uploadImage();
        setUploading(false);
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        imageUrl,
        altText: form.altText.trim() || null,
        sortOrder: Number(form.sortOrder || 0),
        isPublished: form.isPublished,
      };

      const url = editingId
        ? `/api/admin/gallery/${editingId}`
        : "/api/admin/gallery";

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Kayıt kaydedilemedi.");
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl("");
      setSelectedFile(null);

      await loadImages();

      setMessage(
        editingId
          ? "Galeri kaydı güncellendi."
          : "Galeriye yeni görsel eklendi."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Bir hata oluştu."
      );
    } finally {
      setSaving(false);
      setUploading(false);
    }
  }

  async function togglePublished(image: GalleryImage) {
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/gallery/${image.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: image.title,
            description: image.description,
            imageUrl: image.imageUrl,
            altText: image.altText,
            sortOrder: image.sortOrder,
            isPublished: !image.isPublished,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Durum güncellenemedi.");
      }

      await loadImages();

      setMessage(
        image.isPublished
          ? "Görsel taslağa alındı."
          : "Görsel yayına alındı."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Bir hata oluştu."
      );
    }
  }

  async function deleteImage(image: GalleryImage) {
    const confirmed = window.confirm(
      `"${image.title}" görselini silmek istediğine emin misin? Bu işlem geri alınamaz.`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/gallery/${image.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Görsel silinemedi.");
      }

      await loadImages();
      setMessage("Galeri görseli silindi.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Bir hata oluştu."
      );
    }
  }

  return (
    <AdminShell
      title="Galeri Yönetimi"
      description="Klinik fotoğraflarını ve görsel içeriklerini yönet."
    >
      <div className="space-y-7">
        {/* Üst başlık */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-blue-700">
              <Images size={17} />
              <span>Görsel içerikler</span>
            </div>

            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Klinik Galerisi
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Web sitenizde gösterilecek fotoğrafları buradan yönetin.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Yeni Görsel Ekle
          </button>
        </div>

        {/* Bilgilendirme */}
        {message && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <span>{message}</span>
            <button
              type="button"
              onClick={() => setMessage("")}
              className="ml-auto"
              aria-label="Mesajı kapat"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-auto"
              aria-label="Hata mesajını kapat"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* İstatistikler */}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Toplam Görsel"
            value={images.length}
            icon={<Images size={20} />}
            color="blue"
          />

          <StatCard
            label="Yayındaki Görseller"
            value={publishedCount}
            icon={<Eye size={20} />}
            color="emerald"
          />

          <StatCard
            label="Taslak Görseller"
            value={draftCount}
            icon={<EyeOff size={20} />}
            color="amber"
          />
        </div>

        {/* Filtreler */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-md">
              <Search
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Görsel başlığı veya açıklama ara..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { value: "all", label: "Tümü" },
                { value: "published", label: "Yayında" },
                { value: "draft", label: "Taslak" },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() =>
                    setStatusFilter(
                      item.value as "all" | "published" | "draft"
                    )
                  }
                  className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                    statusFilter === item.value
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setError("");
                  void loadImages();
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <RefreshCw size={15} />
                Yenile
              </button>
            </div>
          </div>
        </div>

        {/* Galeri listesi */}
        {loading ? (
          <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-col items-center gap-3 text-slate-500">
              <Loader2 size={30} className="animate-spin text-blue-600" />
              <span className="text-sm">Galeri yükleniyor...</span>
            </div>
          </div>
        ) : filteredImages.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <ImagePlus size={30} />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              {images.length === 0
                ? "Henüz galeri görseli yok"
                : "Sonuç bulunamadı"}
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              {images.length === 0
                ? "Klinik fotoğraflarınızı ekleyerek web sitenizin galerisini oluşturmaya başlayabilirsiniz."
                : "Arama veya durum filtresine uygun bir görsel bulunamadı."}
            </p>

            {images.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                <Plus size={17} />
                İlk Görseli Ekle
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filteredImages.map((image) => (
              <article
                key={image.id}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  <img
                    src={image.imageUrl}
                    alt={image.altText || image.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />

                  <div className="absolute left-3 top-3">
                    <span
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold shadow-sm ${
                        image.isPublished
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {image.isPublished ? "Yayında" : "Taslak"}
                    </span>
                  </div>

                  <div className="absolute right-3 top-3">
                    <span className="rounded-lg bg-black/60 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur">
                      Sıra: {image.sortOrder}
                    </span>
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="truncate font-bold text-slate-900">
                    {image.title}
                  </h3>

                  <p className="mt-2 min-h-[40px] line-clamp-2 text-sm leading-5 text-slate-500">
                    {image.description || "Açıklama eklenmemiş."}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => void togglePublished(image)}
                      title={
                        image.isPublished
                          ? "Taslağa al"
                          : "Yayına al"
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                        image.isPublished
                          ? "text-emerald-700 hover:bg-emerald-50"
                          : "text-amber-700 hover:bg-amber-50"
                      }`}
                    >
                      {image.isPublished ? (
                        <>
                          <EyeOff size={15} />
                          Taslağa al
                        </>
                      ) : (
                        <>
                          <Eye size={15} />
                          Yayına al
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(image)}
                        title="Düzenle"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => void deleteImage(image)}
                        title="Sil"
                        className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Modal */}
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeModal();
              }
            }}
          >
            <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingId
                      ? "Galeri Görselini Düzenle"
                      : "Yeni Galeri Görseli"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Görsel bilgilerini ve yayın durumunu belirle.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving || uploading}
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100"
                  aria-label="Kapat"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="grid gap-6 p-6 lg:grid-cols-2">
                  {/* Görsel alanı */}
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Galeri Görseli
                    </label>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="group relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-blue-400 hover:bg-blue-50/30"
                    >
                      {previewUrl || form.imageUrl ? (
                        <>
                          <img
                            src={previewUrl || form.imageUrl}
                            alt="Görsel önizleme"
                            className="absolute inset-0 h-full w-full object-cover"
                          />

                          <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                            <span className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900">
                              <Upload size={16} />
                              Görseli değiştir
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                            <Upload size={25} />
                          </div>

                          <span className="mt-4 text-sm font-semibold text-slate-700">
                            Görsel seç veya yükle
                          </span>

                          <span className="mt-1 text-xs text-slate-500">
                            JPEG, PNG veya WebP · Maksimum 5 MB
                          </span>
                        </>
                      )}
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];

                        if (!file) return;

                        if (file.size > 5 * 1024 * 1024) {
                          setError("Görsel en fazla 5 MB olabilir.");
                          event.target.value = "";
                          return;
                        }

                        setError("");
                        if (previewUrl) URL.revokeObjectURL(previewUrl);
                        setPreviewUrl(URL.createObjectURL(file));
                        setSelectedFile(file);
                      }}
                    />

                    {selectedFile && (
                      <div className="mt-2 flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-700">
                        <span className="truncate">{selectedFile.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (previewUrl) URL.revokeObjectURL(previewUrl);
                            setPreviewUrl("");
                            setSelectedFile(null);
                            if (fileInputRef.current) {
                              fileInputRef.current.value = "";
                            }
                          }}
                          className="ml-2 shrink-0"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    )}

                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      Yeni görsel seçersen mevcut görselin yerine yüklenir.
                    </p>
                  </div>

                  {/* Form alanları */}
                  <div className="space-y-4">
                    <FormField label="Görsel Başlığı" required>
                      <input
                        value={form.title}
                        onChange={(event) =>
                          updateForm("title", event.target.value)
                        }
                        maxLength={200}
                        required
                        placeholder="Örn. Modern Diyaliz Ünitemiz"
                        className="form-input"
                      />
                    </FormField>

                    <FormField label="Alternatif Metin (Alt Text)">
                      <input
                        value={form.altText}
                        onChange={(event) =>
                          updateForm("altText", event.target.value)
                        }
                        maxLength={250}
                        placeholder="Görseli açıklayan kısa metin"
                        className="form-input"
                      />
                    </FormField>

                    <FormField label="Açıklama">
                      <textarea
                        value={form.description}
                        onChange={(event) =>
                          updateForm("description", event.target.value)
                        }
                        maxLength={500}
                        rows={4}
                        placeholder="Görsel hakkında kısa açıklama..."
                        className="form-input resize-none"
                      />
                    </FormField>

                    <FormField label="Görüntülenme Sırası">
                      <input
                        type="number"
                        value={form.sortOrder}
                        onChange={(event) =>
                          updateForm("sortOrder", event.target.value)
                        }
                        min={0}
                        max={100000}
                        className="form-input"
                      />
                    </FormField>

                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          Web sitesinde yayınla
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Kapalıysa ziyaretçiler bu görseli göremez.
                        </p>
                      </div>

                      <input
                        type="checkbox"
                        checked={form.isPublished}
                        onChange={(event) =>
                          updateForm("isPublished", event.target.checked)
                        }
                        className="h-5 w-5 accent-blue-600"
                      />
                    </label>
                  </div>
                </div>

                {error && (
                  <div className="mx-6 mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving || uploading}
                    className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
                  >
                    Vazgeç
                  </button>

                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving || uploading ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        {uploading ? "Görsel yükleniyor..." : "Kaydediliyor..."}
                      </>
                    ) : (
                      <>
                        <Save size={17} />
                        {editingId ? "Değişiklikleri Kaydet" : "Görseli Ekle"}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .form-input {
          width: 100%;
          border: 1px solid #e2e8f0;
          border-radius: 0.75rem;
          background: #f8fafc;
          padding: 0.75rem 0.875rem;
          font-size: 0.875rem;
          color: #0f172a;
          outline: none;
          transition: all 0.2s;
        }

        .form-input:focus {
          border-color: #2563eb;
          background: white;
          box-shadow: 0 0 0 4px rgb(37 99 235 / 10%);
        }

        .form-input::placeholder {
          color: #94a3b8;
        }
      `}</style>
    </AdminShell>
  );
}

function FormField({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "emerald" | "amber";
}) {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${colorClasses[color]}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
    </div>
  );
}
