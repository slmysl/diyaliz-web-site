"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminShell from "../AdminShell";
import type { DiagramData, Orientation } from "../../../../backend/resources/js/diagram/types";
import DiagramPreview from "./DiagramPreview";
import DiagramTreeEditor from "./DiagramTreeEditor";

const TABS: { slug: string; label: string }[] = [
  { slug: "faaliyet", label: "Kurumsal Faaliyet Şeması" },
  { slug: "organizasyon", label: "Organizasyon Şeması" },
];

const UNSAVED = "Kaydedilmemiş değişiklikler var. Devam edilsin mi?";

export default function AdminDiagramsPage() {
  const [saved, setSaved] = useState<Record<string, DiagramData>>({});
  const [drafts, setDrafts] = useState<Record<string, DiagramData>>({});
  const [active, setActive] = useState("faaliyet");
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const draft = drafts[active];
  const dirty = useMemo(
    () => Boolean(draft && saved[active] && JSON.stringify(draft) !== JSON.stringify(saved[active])),
    [draft, saved, active],
  );
  const anyDirty = useMemo(
    () => Object.keys(drafts).some((slug) => JSON.stringify(drafts[slug]) !== JSON.stringify(saved[slug])),
    [drafts, saved],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [diagramsRes, permsRes] = await Promise.all([
        fetch("/api/admin/diagrams", { cache: "no-store" }),
        fetch("/api/admin/my-permissions", { cache: "no-store" }),
      ]);
      const data = await diagramsRes.json();
      if (!diagramsRes.ok || !data.success) throw new Error(data.error || "Şemalar yüklenemedi.");
      const map: Record<string, DiagramData> = {};
      for (const d of data.diagrams as DiagramData[]) map[d.slug] = d;
      setSaved(map);
      setDrafts(map);
      const perms = await permsRes.json().catch(() => null);
      setCanEdit(Boolean(perms?.success && (perms.role === "SUPER_ADMIN" || perms.permissions?.["diagrams.edit"] === true)));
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

  const update = (patch: Partial<DiagramData>) => {
    setSuccess("");
    setDrafts((prev) => ({ ...prev, [active]: { ...prev[active], ...patch } }));
  };

  const switchTab = (slug: string) => {
    if (slug === active) return;
    if (dirty && !window.confirm(UNSAVED)) return;
    setError("");
    setSuccess("");
    setActive(slug);
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/diagrams/${active}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: draft.title, orientation: draft.orientation, root: draft.root }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Şema kaydedilemedi.");
      setSaved((prev) => ({ ...prev, [active]: data.diagram }));
      setDrafts((prev) => ({ ...prev, [active]: data.diagram }));
      setSuccess("Şema kaydedildi.");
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
    <AdminShell title="Şemalar" description="Kurumsal faaliyet ve organizasyon şemalarını düzenleyin.">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <button
              key={tab.slug}
              type="button"
              onClick={() => switchTab(tab.slug)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active === tab.slug ? "bg-[#0a3a82] text-white" : "bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Yükleniyor...</p>
        ) : !draft ? (
          !error && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Bu şema henüz oluşturulmamış. Sunucuda <code>php artisan db:seed --class=DiagramSeeder</code> komutunu çalıştırın.
            </p>
          )
        ) : (
          <>
            {!canEdit && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Bu şemaları düzenleme yetkiniz yok.
              </p>
            )}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
              <label className="flex flex-1 flex-col gap-1 text-sm">
                <span className="font-semibold text-slate-600">Başlık</span>
                <input
                  value={draft.title}
                  disabled={!canEdit}
                  maxLength={120}
                  onChange={(e) => update({ title: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-semibold text-slate-600">Yön</span>
                <select
                  value={draft.orientation}
                  disabled={!canEdit}
                  onChange={(e) => update({ orientation: e.target.value as Orientation })}
                  className="rounded-lg border border-slate-300 px-3 py-2"
                >
                  <option value="horizontal">Yatay (soldan sağa)</option>
                  <option value="vertical">Dikey (yukarıdan aşağı)</option>
                </select>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={discard}
                  disabled={!canEdit || !dirty || saving}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={!canEdit || !dirty || saving}
                  className="rounded-lg bg-[#0a3a82] px-4 py-2 text-sm font-semibold text-white hover:bg-[#082f6b] disabled:opacity-40"
                >
                  {saving ? "Kaydediliyor..." : "Kaydet"}
                </button>
              </div>
            </div>

            <div className="grid gap-5 xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
              <div className="max-h-[75vh] overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <DiagramTreeEditor root={draft.root} disabled={!canEdit} onChange={(root) => update({ root })} />
              </div>
              <div className="min-w-0 xl:sticky xl:top-4 xl:self-start">
                <DiagramPreview data={draft} />
              </div>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
