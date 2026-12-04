"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminShell from "../AdminShell";
import BlogContentEditor from "@/components/admin/BlogContentEditor";
import ImageUploadField from "@/components/admin/ImageUploadField";

type PageData = {
  slug: string;
  title: string;
  intro: string | null;
  bodyHtml: string;
  imageUrl: string | null;
  updatedAt: string | null;
};

type Draft = { title: string; intro: string; bodyHtml: string; imageUrl: string | null };

const TAB_LABELS: Record<string, string> = {
  hakkimizda: "Hakkımızda",
  "misyon-vizyon": "Misyon ve Vizyon",
  "amac-hedefler": "Amaç ve Hedefler",
};

const UNSAVED = "Kaydedilmemiş değişiklikler var. Devam edilsin mi?";
const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

const toDraft = (p: PageData): Draft => ({
  title: p.title ?? "",
  intro: p.intro ?? "",
  bodyHtml: p.bodyHtml ?? "",
  imageUrl: p.imageUrl ?? null,
});

export default function AdminPagesPage() {
  const [slugs, setSlugs] = useState<string[]>([]);
  const [saved, setSaved] = useState<Record<string, Draft>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [updatedAt, setUpdatedAt] = useState<Record<string, string | null>>({});
  const [active, setActive] = useState("");
  const [canEdit, setCanEdit] = useState(false);
  const [canUpload, setCanUpload] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const draft = drafts[active];
  const isDirty = useCallback(
    (slug: string) => Boolean(drafts[slug] && saved[slug] && JSON.stringify(drafts[slug]) !== JSON.stringify(saved[slug])),
    [drafts, saved],
  );
  const dirty = isDirty(active);
  const anyDirty = useMemo(() => slugs.some((s) => isDirty(s)), [slugs, isDirty]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [pagesRes, permsRes] = await Promise.all([
        fetch("/api/admin/pages", { cache: "no-store" }),
        fetch("/api/admin/my-permissions", { cache: "no-store" }),
      ]);
      const data = await pagesRes.json();
      if (!pagesRes.ok || !data.success) throw new Error(data.error || "Sayfalar yüklenemedi.");
      const pages = data.pages as PageData[];
      const map: Record<string, Draft> = {};
      const times: Record<string, string | null> = {};
      for (const p of pages) {
        map[p.slug] = toDraft(p);
        times[p.slug] = p.updatedAt ?? null;
      }
      setSlugs(pages.map((p) => p.slug));
      setSaved(map);
      setDrafts(map);
      setUpdatedAt(times);
      setActive((current) => current || pages[0]?.slug || "");
      const perms = await permsRes.json().catch(() => null);
      const has = (key: string) => Boolean(perms?.success && (perms.role === "SUPER_ADMIN" || perms.permissions?.[key] === true));
      setCanEdit(has("pages.edit"));
      setCanUpload(has("pages.upload"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!anyDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [anyDirty]);

  const update = (patch: Partial<Draft>) => {
    setSuccess("");
    setDrafts((prev) => ({ ...prev, [active]: { ...prev[active], ...patch } }));
  };

  const switchTab = (slug: string) => {
    if (slug === active) return;
    if (dirty && !window.confirm(UNSAVED)) return;
    if (dirty) setDrafts((prev) => ({ ...prev, [active]: saved[active] }));
    setError("");
    setSuccess("");
    setActive(slug);
  };

  const save = async () => {
    if (!draft) return;
    if (!draft.title.trim()) {
      setError("Sayfa başlığı zorunludur.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/pages/${active}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          intro: draft.intro,
          bodyHtml: draft.bodyHtml,
          imageUrl: draft.imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Sayfa kaydedilemedi.");
      const next = toDraft(data.page as PageData);
      setSaved((prev) => ({ ...prev, [active]: next }));
      setDrafts((prev) => ({ ...prev, [active]: next }));
      setUpdatedAt((prev) => ({ ...prev, [active]: (data.page as PageData).updatedAt ?? null }));
      setSuccess("Sayfa kaydedildi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    setDrafts((prev) => ({ ...prev, [active]: saved[active] }));
    setError("");
    setSuccess("");
  };

  return (
    <AdminShell title="Sayfalar" description="Hakkımızda, Misyon ve Vizyon, Amaç ve Hedefler sayfalarının içeriğini düzenleyin.">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {slugs.map((slug) => (
            <button
              key={slug}
              type="button"
              onClick={() => switchTab(slug)}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                active === slug ? "bg-blue-600 text-white shadow-sm" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {TAB_LABELS[slug] ?? slug}
              {isDirty(slug) && <span className="ml-1.5" aria-label="Kaydedilmemiş">•</span>}
            </button>
          ))}
        </div>

        {(error || success) && (
          <div
            role="alert"
            className={`rounded-xl border px-4 py-3 text-sm font-medium ${
              error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {error || success}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
            Sayfalar yükleniyor...
          </div>
        ) : draft ? (
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            {!canEdit && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Bu sayfaları düzenleme yetkiniz yok; yalnızca görüntüleyebilirsiniz.
              </p>
            )}
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="page-title">
                Sayfa başlığı
              </label>
              <input
                id="page-title"
                type="text"
                maxLength={120}
                value={draft.title}
                disabled={!canEdit || saving}
                onChange={(e) => update({ title: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="page-intro">
                Kısa açıklama
              </label>
              <textarea
                id="page-intro"
                rows={3}
                maxLength={500}
                value={draft.intro}
                disabled={!canEdit || saving}
                onChange={(e) => update({ intro: e.target.value })}
                className={inputClass + " resize-y"}
              />
            </div>
            <div>
              <p className="mb-2 block text-sm font-semibold text-slate-700">İçerik</p>
              {/* key: sekme değişince editör yeni içerikle yeniden kurulur */}
              <BlogContentEditor
                key={active}
                value={draft.bodyHtml}
                disabled={!canEdit || saving}
                onChange={(html) => update({ bodyHtml: html })}
              />
            </div>
            <ImageUploadField
              label="Sayfa görseli"
              value={draft.imageUrl}
              uploadUrl="/api/admin/pages/upload"
              onChange={(url) => update({ imageUrl: url })}
              disabled={!canEdit || !canUpload || saving}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <p className="text-xs text-slate-400">
                {updatedAt[active] ? `Son güncelleme: ${new Date(updatedAt[active] as string).toLocaleString("tr-TR")}` : "Henüz düzenlenmedi; varsayılan metin gösteriliyor."}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={discard}
                  disabled={!dirty || saving}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={!canEdit || !dirty || saving}
                  className="rounded-xl bg-blue-600 px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Kaydediliyor..." : "Kaydet"}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </AdminShell>
  );
}
