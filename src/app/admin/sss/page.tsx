
"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "../AdminShell";

type FAQ = {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};

async function fetchFAQs(): Promise<FAQ[]> {
  const response = await fetch("/api/admin/faq", { cache: "no-store" });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Sorular yüklenemedi.");
  }
  return data.faqs as FAQ[];
}

type FAQForm = {
  question: string;
  answer: string;
  sortOrder: number;
  isPublished: boolean;
};

const emptyForm: FAQForm = {
  question: "",
  answer: "",
  sortOrder: 0,
  isPublished: true,
};

export default function AdminFAQPage() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [form, setForm] = useState<FAQForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadFAQs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setFaqs(await fetchFAQs());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Beklenmeyen bir hata oluştu.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchFAQs()
      .then((items) => {
        if (!active) return;
        setError("");
        setFaqs(items);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.question.trim() || !form.answer.trim()) {
      setError("Soru ve cevap alanları zorunludur.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        editingId
          ? `/api/admin/faq/${encodeURIComponent(editingId)}`
          : "/api/admin/faq",
        {
          method: editingId ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "İşlem gerçekleştirilemedi.");
      }

      setSuccess(
        editingId
          ? "Soru başarıyla güncellendi."
          : "Yeni soru başarıyla eklendi.",
      );

      resetForm();
      await loadFAQs();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "İşlem sırasında hata oluştu.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (faq: FAQ) => {
    setEditingId(faq.id);
    setForm({
      question: faq.question,
      answer: faq.answer,
      sortOrder: faq.sortOrder,
      isPublished: faq.isPublished,
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleDelete = async (faq: FAQ) => {
    const confirmed = window.confirm(
      `"${faq.question}" sorusunu silmek istediğine emin misin?`,
    );

    if (!confirmed) return;

    setDeletingId(faq.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/faq/${encodeURIComponent(faq.id)}`,
        {
          method: "DELETE",
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Soru silinemedi.");
      }

      if (editingId === faq.id) {
        resetForm();
      }

      setSuccess("Soru başarıyla silindi.");
      await loadFAQs();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Silme işlemi başarısız oldu.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  const togglePublish = async (faq: FAQ) => {
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/admin/faq/${encodeURIComponent(faq.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            isPublished: !faq.isPublished,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Yayın durumu değiştirilemedi.");
      }

      setSuccess(
        faq.isPublished
          ? "Soru yayından kaldırıldı."
          : "Soru yayınlandı.",
      );

      await loadFAQs();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Yayın durumu değiştirilemedi.",
      );
    }
  };

  const filteredFAQs = faqs.filter((faq) => {
    const searchText = search.toLocaleLowerCase("tr-TR");

    return (
      faq.question.toLocaleLowerCase("tr-TR").includes(searchText) ||
      faq.answer.toLocaleLowerCase("tr-TR").includes(searchText)
    );
  });

  const publishedCount = faqs.filter((faq) => faq.isPublished).length;
  const draftCount = faqs.length - publishedCount;

  return (
    <AdminShell
      title="Sıkça Sorulan Sorular"
      description="Ziyaretçilerinizin sorularını ve bilgilendirme içeriklerini yönetin."
    >
      <div className="space-y-7">

        {/* Sayfa işlemleri */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              SSS Yönetimi
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Sorularınızı ekleyebilir, düzenleyebilir ve yayınlayabilirsiniz.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            + Yeni soru ekle
          </button>
        </div>

        {/* İstatistikler */}
        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Toplam soru"
            value={faqs.length}
            description="Kayıtlı tüm sorular"
            color="blue"
          />

          <StatCard
            label="Yayında"
            value={publishedCount}
            description="Ziyaretçilere gösterilen"
            color="green"
          />

          <StatCard
            label="Taslak / gizli"
            value={draftCount}
            description="Henüz yayınlanmayan"
            color="amber"
          />
        </section>

        {/* Bildirimler */}
        {(error || success) && (
          <div
            role="alert"
            className={`rounded-xl border px-4 py-3 text-sm font-medium ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {error || success}
          </div>
        )}

        {/* Soru formu */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? "Soruyu düzenle" : "Yeni soru ekle"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Soru ve cevap bilgilerini aşağıdaki alanlardan yönetebilirsiniz.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-7">
            <div>
              <label
                htmlFor="faq-question"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Soru
              </label>

              <input
                id="faq-question"
                type="text"
                maxLength={500}
                required
                value={form.question}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    question: event.target.value,
                  }))
                }
                placeholder="Örn. Diyaliz tedavisi ne kadar sürer?"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />

              <p className="mt-1 text-right text-xs text-slate-400">
                {form.question.length}/500
              </p>
            </div>

            <div>
              <label
                htmlFor="faq-answer"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Cevap
              </label>

              <textarea
                id="faq-answer"
                rows={6}
                maxLength={10000}
                required
                value={form.answer}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    answer: event.target.value,
                  }))
                }
                placeholder="Sorunun cevabını buraya yazın..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-7 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              />

              <p className="mt-1 text-right text-xs text-slate-400">
                {form.answer.length}/10000
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="faq-order"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Gösterim sırası
                </label>

                <input
                  id="faq-order"
                  type="number"
                  min={0}
                  max={100000}
                  step={1}
                  value={form.sortOrder}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      sortOrder: Number(event.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition hover:bg-blue-50/50">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      isPublished: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-blue-600"
                />

                <span>
                  <span className="block text-sm font-semibold text-slate-800">
                    Hemen yayınla
                  </span>

                  <span className="mt-1 block text-xs text-slate-500">
                    Kapalıysa ziyaretçilere gösterilmez.
                  </span>
                </span>
              </label>
            </div>

            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Kaydediliyor..."
                  : editingId
                    ? "Değişiklikleri kaydet"
                    : "Soruyu ekle"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Vazgeç
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Kayıtlı sorular */}
        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Kayıtlı sorular
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Toplam {faqs.length} kayıt bulunuyor.
              </p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Soru veya cevap ara..."
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 sm:max-w-xs"
            />
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Sorular yükleniyor...
            </div>
          ) : filteredFAQs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="font-semibold text-slate-700">
                {search
                  ? "Aramanızla eşleşen soru bulunamadı."
                  : "Henüz soru eklenmemiş."}
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Yeni soru ekleyerek başlayabilirsiniz.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFAQs.map((faq) => (
                <article
                  key={faq.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                          Sıra: {faq.sortOrder}
                        </span>

                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                            faq.isPublished
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {faq.isPublished ? "Yayında" : "Gizli"}
                        </span>
                      </div>

                      <h3 className="break-words text-base font-bold leading-7 text-slate-900">
                        {faq.question}
                      </h3>

                      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                        {faq.answer}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                      <button
                        type="button"
                        onClick={() => void togglePublish(faq)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                      >
                        {faq.isPublished ? "Yayından kaldır" : "Yayınla"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEdit(faq)}
                        className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                      >
                        Düzenle
                      </button>

                      <button
                        type="button"
                        disabled={deletingId === faq.id}
                        onClick={() => void handleDelete(faq)}
                        className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                      >
                        {deletingId === faq.id ? "Siliniyor..." : "Sil"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}

function StatCard({
  label,
  value,
  description,
  color,
}: {
  label: string;
  value: number;
  description: string;
  color: "blue" | "green" | "amber";
}) {
  const colors = {
    blue: {
      icon: "bg-blue-50 text-blue-600",
      number: "text-blue-700",
    },
    green: {
      icon: "bg-emerald-50 text-emerald-600",
      number: "text-emerald-700",
    },
    amber: {
      icon: "bg-amber-50 text-amber-600",
      number: "text-amber-700",
    },
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className={`mt-3 text-3xl font-bold tracking-tight ${colors[color].number}`}>
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors[color].icon}`}>
          <span className="text-lg font-bold">✓</span>
        </span>
      </div>
    </div>
  );
}
