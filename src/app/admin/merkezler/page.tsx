"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import AdminShell from "../AdminShell";

type Center = {
  id: string;
  name: string;
  description: string;
  linkUrl: string | null;
  sortOrder: number;
};

type CenterForm = { name: string; description: string; linkUrl: string };

const emptyForm: CenterForm = { name: "", description: "", linkUrl: "" };
const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

export default function AdminCentersPage() {
  const [centers, setCenters] = useState<Center[]>([]);
  const [form, setForm] = useState<CenterForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [perms, setPerms] = useState({ create: false, edit: false, remove: false });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [res, permsRes] = await Promise.all([
        fetch("/api/admin/centers", { cache: "no-store" }),
        fetch("/api/admin/my-permissions", { cache: "no-store" }),
      ]);
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Merkezler yüklenemedi.");
      setCenters(data.centers as Center[]);
      const p = await permsRes.json().catch(() => null);
      const has = (key: string) => Boolean(p?.success && (p.role === "SUPER_ADMIN" || p.permissions?.[key] === true));
      setPerms({ create: has("centers.create"), edit: has("centers.edit"), remove: has("centers.delete") });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const startEdit = (center: Center) => {
    setEditingId(center.id);
    setForm({ name: center.name, description: center.description, linkUrl: center.linkUrl ?? "" });
    setError("");
    setSuccess("");
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!form.name.trim() || !form.description.trim()) {
      setError("Merkez adı ve açıklama zorunludur.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(editingId ? `/api/admin/centers/${editingId}` : "/api/admin/centers", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          description: form.description.trim(),
          linkUrl: form.linkUrl.trim() === "" ? null : form.linkUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Merkez kaydedilemedi.");
      const saved = data.center as Center;
      setCenters((prev) => (editingId ? prev.map((c) => (c.id === saved.id ? saved : c)) : [...prev, saved]));
      setSuccess(editingId ? "Merkez güncellendi." : "Merkez eklendi.");
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (center: Center) => {
    if (!window.confirm(`"${center.name}" merkezi silinsin mi? Bu işlem geri alınamaz.`)) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch(`/api/admin/centers/${center.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Merkez silinemedi.");
      setCenters((prev) => prev.filter((c) => c.id !== center.id));
      if (editingId === center.id) resetForm();
      setSuccess("Merkez silindi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setBusy(false);
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= centers.length) return;
    const next = [...centers];
    [next[index], next[target]] = [next[target], next[index]];
    const previous = centers;
    setCenters(next);
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/admin/centers/order", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: next.map((c) => c.id) }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Sıralama kaydedilemedi.");
      if (Array.isArray(data.centers)) setCenters(data.centers as Center[]);
      setSuccess("Sıralama güncellendi.");
    } catch (err) {
      setCenters(previous);
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setBusy(false);
    }
  };

  const canSubmit = editingId ? perms.edit : perms.create;

  return (
    <AdminShell title="Merkezler" description="Merkezlerimiz sayfasında listelenen merkezleri yönetin.">
      <div className="space-y-5">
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

        <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">Merkez listesi</h2>
              <p className="mt-1 text-xs text-slate-500">Sıra, sitedeki görünüm sırasıdır.</p>
            </div>
            {loading ? (
              <p className="p-8 text-center text-sm text-slate-500">Merkezler yükleniyor...</p>
            ) : centers.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">Henüz merkez eklenmedi.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {centers.map((center, index) => (
                  <li key={center.id} data-testid="center-row" className="flex items-start gap-3 px-5 py-4">
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        aria-label={`${center.name} yukarı taşı`}
                        disabled={!perms.edit || busy || index === 0}
                        onClick={() => move(index, -1)}
                        className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label={`${center.name} aşağı taşı`}
                        disabled={!perms.edit || busy || index === centers.length - 1}
                        onClick={() => move(index, 1)}
                        className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <ArrowDown size={14} />
                      </button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">{center.name}</p>
                      <p className="mt-1 text-sm text-slate-600">{center.description}</p>
                      {center.linkUrl && <p className="mt-1 truncate text-xs text-blue-700">{center.linkUrl}</p>}
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label={`${center.name} düzenle`}
                        disabled={!perms.edit || busy}
                        onClick={() => startEdit(center)}
                        className="rounded-md p-2 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={`${center.name} sil`}
                        disabled={!perms.remove || busy}
                        onClick={() => remove(center)}
                        className="rounded-md p-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <form onSubmit={submit} className="space-y-4 self-start rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">{editingId ? "Merkezi düzenle" : "Yeni merkez ekle"}</h2>
            <div>
              <label htmlFor="center-name" className="mb-2 block text-sm font-semibold text-slate-700">
                Merkez adı
              </label>
              <input
                id="center-name"
                type="text"
                maxLength={120}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="center-description" className="mb-2 block text-sm font-semibold text-slate-700">
                Açıklama
              </label>
              <textarea
                id="center-description"
                rows={4}
                maxLength={500}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className={inputClass + " resize-y"}
              />
            </div>
            <div>
              <label htmlFor="center-link" className="mb-2 block text-sm font-semibold text-slate-700">
                Bağlantı (isteğe bağlı)
              </label>
              <input
                id="center-link"
                type="url"
                maxLength={2000}
                value={form.linkUrl}
                onChange={(e) => setForm((f) => ({ ...f, linkUrl: e.target.value }))}
                placeholder="https://..."
                className={inputClass}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy || !canSubmit}
                className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Kaydediliyor..." : editingId ? "Güncelle" : "Ekle"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Vazgeç
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </AdminShell>
  );
}
