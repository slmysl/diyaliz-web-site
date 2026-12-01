"use client";

import AdminShell from "../AdminShell";
import {
  FormEvent,
  ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Search, Plus, Pencil, Trash2, X, Stethoscope, Eye, EyeOff,
  RefreshCw, Image as ImageIcon, Users, CheckCircle2, AlertCircle,
} from "lucide-react";

type Doctor = {
  id: string;
  name: string;
  title: string;
  specialty: string | null;
  bio: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
};

type DoctorForm = {
  name: string;
  title: string;
  specialty: string;
  bio: string;
  imageUrl: string;
  sortOrder: string;
  isPublished: boolean;
};

const emptyForm: DoctorForm = {
  name: "",
  title: "",
  specialty: "",
  bio: "",
  imageUrl: "",
  sortOrder: "0",
  isPublished: true,
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10";

export default function DoktorlarPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [publishedFilter, setPublishedFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DoctorForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);    
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (publishedFilter !== "all") params.set("published", publishedFilter);
      const response = await fetch(`/api/admin/doctors?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || "Doktorlar yüklenemedi.");
      setDoctors(payload.doctors as Doctor[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Doktorlar yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  }, [search, publishedFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadDoctors(), 250);
    return () => window.clearTimeout(timer);
  }, [loadDoctors]);

  const publishedCount = useMemo(() => doctors.filter((doctor) => doctor.isPublished).length, [doctors]);
  const draftCount = doctors.length - publishedCount;

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
    setModalOpen(true);
  }

  function openEdit(doctor: Doctor) {
    setEditingId(doctor.id);
    setForm({
      name: doctor.name,
      title: doctor.title,
      specialty: doctor.specialty ?? "",
      bio: doctor.bio ?? "",
      imageUrl: doctor.imageUrl ?? "",
      sortOrder: String(doctor.sortOrder),
      isPublished: doctor.isPublished,
    });
    setError("");
    setNotice("");
    setModalOpen(true);
  }

  function updateForm<K extends keyof DoctorForm>(key: K, value: DoctorForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }
    async function handlePhotoSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setNotice("");

    if (file.size === 0) {
        setError("Seçtiğin fotoğraf boş.");
        event.target.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        setError("Fotoğraf en fazla 5 MB olabilir.");
        event.target.value = "";
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploadingImage(true);

    try {
        const response = await fetch("/api/admin/doctors/upload", {
        method: "POST",
        body: formData,
        });

        const payload: {
        success?: boolean;
        imageUrl?: string;
        error?: string;
        } = await response.json();

        if (
        !response.ok ||
        !payload.success ||
        typeof payload.imageUrl !== "string" ||
        !payload.imageUrl.endsWith(".webp")
        ) {
        throw new Error(
            payload.error || "Fotoğraf yüklenemedi veya WebP'ye dönüştürülemedi.",
        );
        }

        updateForm("imageUrl", payload.imageUrl);
        setNotice("Fotoğraf WebP formatına dönüştürüldü ve yüklendi.");
    } catch (e) {
        setError(
        e instanceof Error
            ? e.message
            : "Fotoğraf yüklenirken bir hata oluştu.",
        );
    } finally {
        setUploadingImage(false);
        event.target.value = "";
    }
    }
  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const sortOrder = Number(form.sortOrder);
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
      setError("Sıralama 0 ile 100000 arasında bir tam sayı olmalıdır.");
      setSaving(false);
      return;
    }

    const body = {
      name: form.name.trim(),
      title: form.title.trim(),
      specialty: form.specialty.trim() || null,
      bio: form.bio.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
      sortOrder,
      isPublished: form.isPublished,
    };

    try {
      const response = await fetch(
        editingId ? `/api/admin/doctors/${encodeURIComponent(editingId)}` : "/api/admin/doctors",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(body),
        },
      );
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || "Doktor kaydedilemedi.");
      setModalOpen(false);
      setNotice(editingId ? "Doktor bilgileri güncellendi." : "Doktor başarıyla eklendi.");
      await loadDoctors();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Kaydetme sırasında hata oluştu.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(doctor: Doctor) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/doctors/${encodeURIComponent(doctor.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ isPublished: !doctor.isPublished }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || "Yayın durumu değiştirilemedi.");
      setNotice(doctor.isPublished ? "Doktor yayından kaldırıldı." : "Doktor yayımlandı.");
      await loadDoctors();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Yayın durumu değiştirilemedi.");
    }
  }

  async function deleteDoctor(doctor: Doctor) {
    const confirmed = window.confirm(
      `${doctor.name} kaydını kalıcı olarak silmek istediğine emin misin? Bu işlem geri alınamaz.`,
    );
    if (!confirmed) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/doctors/${encodeURIComponent(doctor.id)}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || "Doktor silinemedi.");
      setNotice("Doktor kaydı silindi.");
      await loadDoctors();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Doktor silinemedi.");
    }
  }

    return (
    <AdminShell
      title="Doktorlar"
      description="Doktor profillerini, uzmanlık bilgilerini ve web sitesindeki yayın durumlarını yönetin."
    >
      <main className="min-h-screen bg-slate-50/80 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-700">
              <Stethoscope size={15} /> İçerik yönetimi
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-950">Doktorlar</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Doktor profillerini, uzmanlık bilgilerini ve web sitesindeki yayın durumlarını yönetin.
            </p>
          </div>
          <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-800">
            <Plus size={17} /> Yeni doktor ekle
          </button>
        </header>

        {notice && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 size={17} /> {notice}
            <button className="ml-auto" onClick={() => setNotice("")} aria-label="Bildirimi kapat"><X size={16} /></button>
          </div>
        )}
        {error && !modalOpen && (
          <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle size={17} /> {error}
            <button className="ml-auto" onClick={() => setError("")} aria-label="Hatayı kapat"><X size={16} /></button>
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Filtrelenen doktor" value={doctors.length} icon={<Users size={19} />} />
          <StatCard label="Yayında" value={publishedCount} icon={<Eye size={19} />} />
          <StatCard label="Taslak / gizli" value={draftCount} icon={<EyeOff size={19} />} />
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} className={`${inputClass} pl-10`} placeholder="Doktor adı, unvan veya uzmanlık ara..." />
            </div>
            <div className="flex gap-2">
              <select value={publishedFilter} onChange={(event) => setPublishedFilter(event.target.value)} className={`${inputClass} sm:w-44`}>
                <option value="all">Tüm doktorlar</option>
                <option value="true">Yayında</option>
                <option value="false">Taslak / gizli</option>
              </select>
              <button onClick={() => void loadDoctors()} title="Yenile" className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 px-3 text-slate-600 hover:bg-slate-50"><RefreshCw size={17} /></button>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500"><RefreshCw className="animate-spin" size={18} /> Doktorlar yükleniyor...</div>
          ) : doctors.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 rounded-2xl bg-slate-100 p-4 text-slate-500"><Stethoscope size={28} /></div>
              <h2 className="font-semibold text-slate-900">Doktor bulunamadı</h2>
              <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">Arama veya filtreyi değiştirebilir ya da ilk doktor kaydını ekleyebilirsin.</p>
              <button onClick={openCreate} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold hover:bg-slate-50"><Plus size={16} /> Doktor ekle</button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {doctors.map((doctor) => (
                <article key={doctor.id} className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:px-5">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-slate-400">
                      {doctor.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={doctor.imageUrl} alt={doctor.name} className="h-full w-full object-cover" />
                      ) : <ImageIcon size={24} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-semibold text-slate-950">{doctor.name}</h2>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${doctor.isPublished ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                          {doctor.isPublished ? "Yayında" : "Taslak"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{doctor.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{doctor.specialty || "Uzmanlık alanı belirtilmedi"} · Sıra: {doctor.sortOrder}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <button onClick={() => void togglePublished(doctor)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-800">
                      {doctor.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}{doctor.isPublished ? "Yayından kaldır" : "Yayımla"}
                    </button>
                    <button onClick={() => openEdit(doctor)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"><Pencil size={15} /> Düzenle</button>
                    <button onClick={() => void deleteDoctor(doctor)} aria-label={`${doctor.name} doktorunu sil`} className="inline-flex items-center justify-center rounded-lg border border-rose-100 p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={16} /></button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <footer className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
            Sıralama numarası küçük olan doktorlar önce gösterilir.
          </footer>
        </section>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModalOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="doctor-modal-title" className="my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">Doktor profili</p>
                <h2 id="doctor-modal-title" className="mt-1 text-xl font-bold text-slate-950">{editingId ? "Doktoru düzenle" : "Yeni doktor ekle"}</h2>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} disabled={saving} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Pencereyi kapat"><X size={19} /></button>
            </header>
            <form onSubmit={submitForm} className="space-y-5 p-5 sm:p-6">
              {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</div>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Doktor adı soyadı *">
                  <input required maxLength={150} value={form.name} onChange={(e) => updateForm("name", e.target.value)} className={inputClass} placeholder="Dr. Ad Soyad" />
                </Field>
                <Field label="Unvan *">
                  <input required maxLength={150} value={form.title} onChange={(e) => updateForm("title", e.target.value)} className={inputClass} placeholder="Nefroloji Uzmanı" />
                </Field>
                <Field label="Uzmanlık alanı">
                  <input maxLength={150} value={form.specialty} onChange={(e) => updateForm("specialty", e.target.value)} className={inputClass} placeholder="Nefroloji" />
                </Field>
                <Field label="Sıralama numarası">
                  <input type="number" min={0} max={100000} step={1} value={form.sortOrder} onChange={(e) => updateForm("sortOrder", e.target.value)} className={inputClass} />
                </Field>
              </div>
              <Field label="Doktor fotoğrafı">
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingImage || saving}
                        className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {uploadingImage ? (
                        <RefreshCw size={17} className="animate-spin" />
                        ) : (
                        <ImageIcon size={17} />
                        )}
                        {uploadingImage ? "WebP hazırlanıyor..." : "Fotoğraf seç ve yükle"}
                    </button>

                    {form.imageUrl && (
                        <button
                        type="button"
                        disabled={uploadingImage || saving}
                        onClick={() => updateForm("imageUrl", "")}
                        className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                        >
                        Fotoğrafı kaldır
                        </button>
                    )}

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploadingImage || saving}
                        onChange={handlePhotoSelect}
                    />
                    </div>

                    <p className="text-xs leading-5 text-slate-500">
                    Fotoğrafı seçtiğinde sunucuya yüklenir ve otomatik olarak WebP
                    formatına dönüştürülür. En fazla 5 MB.
                    </p>

                    <div className="border-t border-slate-100 pt-3">
                    <label className="mb-2 block text-xs font-medium text-slate-600">
                        Veya mevcut fotoğraf adresini gir
                    </label>

                    <input
                        type="text"
                        maxLength={2000}
                        value={form.imageUrl}
                        onChange={(e) => updateForm("imageUrl", e.target.value)}
                        className={inputClass}
                        placeholder="/uploads/doctors/doktor.webp veya https://..."
                        disabled={uploadingImage}
                    />
                    </div>

                    {form.imageUrl.trim() && (
                    <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={form.imageUrl.trim()}
                            alt="Doktor fotoğrafı önizlemesi"
                            className="h-full w-full object-cover"
                            onError={(event) => {
                            event.currentTarget.style.display = "none";
                            }}
                        />
                        </div>

                        <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-700">
                            Fotoğraf önizlemesi
                        </p>
                        <p className="mt-1 break-all text-xs text-slate-500">
                            {form.imageUrl}
                        </p>
                        {form.imageUrl.startsWith("/uploads/doctors/") &&
                            form.imageUrl.endsWith(".webp") && (
                            <span className="mt-1 inline-block text-xs font-semibold text-emerald-700">
                                WebP formatı
                            </span>
                            )}
                        </div>
                    </div>
                    )}
                </div>
                </Field>
              <Field label="Biyografi">
                <textarea rows={5} maxLength={10000} value={form.bio} onChange={(e) => updateForm("bio", e.target.value)} className={`${inputClass} resize-y`} placeholder="Doktor hakkında kısa bilgi..." />
                <p className="mt-1 text-right text-xs text-slate-400">{form.bio.length}/10000</p>
              </Field>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
                <input type="checkbox" checked={form.isPublished} onChange={(e) => updateForm("isPublished", e.target.checked)} className="mt-1 h-4 w-4 accent-cyan-700" />
                <span><span className="block text-sm font-semibold text-slate-800">Web sitesinde yayımla</span><span className="mt-1 block text-xs leading-5 text-slate-500">Kapalı olduğunda doktor taslak olarak saklanır ve herkese açık doktor listesinde gösterilmemelidir.</span></span>
              </label>
              <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setModalOpen(false)} disabled={saving || uploadingImage} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Vazgeç</button>
                <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-60">
                  {saving && <RefreshCw className="animate-spin" size={16} />}{saving ? "Kaydediliyor..." : editingId ? "Değişiklikleri kaydet" : "Doktoru ekle"}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="mb-2 block text-sm font-semibold text-slate-700">{label}</label>{children}</div>;
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="rounded-xl bg-cyan-50 p-2.5 text-cyan-800">{icon}</span>
      </div>
      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-950">{value}</p>
    </div>
  );
}
