"use client";

import AdminShell from "../AdminShell";
import { readAdminBrand, slugifyFilename } from "@/lib/admin-brand";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Archive,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileSpreadsheet,
  LoaderCircle,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

type AppointmentStatus = "PENDING" | "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED";
type FilterValue = "ALL" | AppointmentStatus;

type Appointment = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  preferredDate: string;
  preferredTime: string;
  message: string | null;
  status: AppointmentStatus;
  adminNote: string | null;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

type Counts = Record<FilterValue, number>;
type ApiResponse = {
  success?: boolean;
  error?: string;
  message?: string;
  appointments?: Appointment[];
  appointment?: Appointment;
  archived?: boolean;
  pagination?: { page: number; pageSize: number; total: number; totalPages: number };
  counts?: Counts;
};

const filters: { label: string; value: FilterValue }[] = [
  { label: "Tüm Randevular", value: "ALL" },
  { label: "Bekleyen", value: "PENDING" },
  { label: "Onaylanan", value: "CONFIRMED" },
  { label: "Reddedilen", value: "REJECTED" },
  { label: "İptal Edilen", value: "CANCELLED" },
  { label: "Tamamlanan", value: "COMPLETED" },
];

const statusLabels: Record<AppointmentStatus, string> = {
  PENDING: "Bekliyor",
  CONFIRMED: "Onaylandı",
  REJECTED: "Reddedildi",
  CANCELLED: "İptal edildi",
  COMPLETED: "Tamamlandı",
};

const emptyCounts: Counts = {
  ALL: 0,
  PENDING: 0,
  CONFIRMED: 0,
  REJECTED: 0,
  CANCELLED: 0,
  COMPLETED: 0,
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function statusStyle(status: AppointmentStatus) {
  switch (status) {
    case "PENDING": return "border-amber-200 bg-amber-50 text-amber-700";
    case "CONFIRMED": return "border-blue-200 bg-blue-50 text-blue-700";
    case "REJECTED": return "border-rose-400/20 bg-rose-400/10 text-rose-700";
    case "CANCELLED": return "border-slate-400/20 bg-slate-400/10 text-slate-700";
    case "COMPLETED": return "border-emerald-400/20 bg-emerald-400/10 text-emerald-700";
  }
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [counts, setCounts] = useState<Counts>(emptyCounts);
  const [filter, setFilter] = useState<FilterValue>("ALL");
  const [showArchived, setShowArchived] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingId, setSavingId] = useState("");
  const [archivingId, setArchivingId] = useState("");
  const [exporting, setExporting] = useState(false);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [editStatus, setEditStatus] = useState<AppointmentStatus>("PENDING");
  const [editNote, setEditNote] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(page), status: filter });
      if (showArchived) params.set("archived", "true");
      if (search) params.set("q", search);
      if (dateFilter) params.set("date", dateFilter);

      const response = await fetch(`/api/admin/appointments?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const data = (await response.json()) as ApiResponse;
      if (response.status === 401) {
        window.location.replace("/admin/giris");
        return;
      }
      if (!response.ok || !data.success) throw new Error(data.error || "Randevular yüklenemedi.");

      setAppointments(data.appointments ?? []);
      setCounts(data.counts ?? emptyCounts);
      setTotal(data.pagination?.total ?? 0);
      setTotalPages(Math.max(1, data.pagination?.totalPages ?? 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bir bağlantı hatası oluştu.");
    } finally {
      setLoading(false);
    }
  }, [page, filter, search, dateFilter, showArchived]);

  useEffect(() => {
    // Liste API üzerinden güncellenir.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadAppointments();
  }, [loadAppointments]);

  function chooseFilter(value: FilterValue) {
    setFilter(value);
    setPage(1);
    setSelected(null);
    setNotice("");
    setError("");
  }

  function switchView(archived: boolean) {
    setShowArchived(archived);
    setPage(1);
    setFilter("ALL");
    setSelected(null);
    setNotice("");
    setError("");
  }

  function searchAppointments(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
    setSelected(null);
    setNotice("");
  }

  function openAppointment(appointment: Appointment) {
    setSelected(appointment);
    setEditStatus(appointment.status);
    setEditNote(appointment.adminNote ?? "");
    setNotice("");
    setError("");
  }

  async function exportAppointmentsToExcel() {
    if (exporting || showArchived) return;
    setExporting(true);
    setError("");
    setNotice("");
    try {
      const params = new URLSearchParams({ status: filter });
      if (search) params.set("q", search);
      const response = await fetch(`/api/admin/appointments/export?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
      });
      if (response.status === 401) {
        window.location.replace("/admin/giris");
        return;
      }
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Excel dosyası oluşturulamadı.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${slugifyFilename(readAdminBrand().siteName)}-randevular.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Excel dosyası indirme işlemi başlatıldı.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Excel dosyası indirilirken bir hata oluştu.");
    } finally {
      setExporting(false);
    }
  }

  async function deleteAppointment(appointment: Appointment) {
    if (savingId || archivingId) return;
    const confirmed = window.confirm(
      `${appointment.fullName} adlı hastanın randevusu kalıcı olarak silinsin mi? Bu işlem geri alınamaz. İşlem geçmişi korunacaktır.`,
    );
    if (!confirmed) return;

    setArchivingId(appointment.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/appointments?id=${encodeURIComponent(appointment.id)}`, {
        method: "DELETE",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const data = (await response.json()) as ApiResponse;
      if (response.status === 401) {
        window.location.replace("/admin/giris");
        return;
      }
      if (!response.ok || !data.success) throw new Error(data.error || "Randevu silinemedi.");
      if (selected?.id === appointment.id) setSelected(null);
      setNotice(data.message || "Randevu kalıcı olarak silindi. İşlem günlüğü korundu.");
      if (appointments.length === 1 && page > 1) setPage((current) => Math.max(1, current - 1));
      else await loadAppointments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Randevu silinirken bir hata oluştu.");
    } finally {
      setArchivingId("");
    }
  }

  async function archiveAppointment(appointment: Appointment) {
    if (savingId || archivingId) return;
    const confirmed = window.confirm(
      appointment.fullName + " adlı hastanın randevusu arşive alınsın mı? Kayıt geri yüklenebilir.",
    );
    if (!confirmed) return;

    setArchivingId(appointment.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/appointments/${encodeURIComponent(appointment.id)}/archive`, {
        method: "PATCH",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const data = (await response.json()) as ApiResponse;
      if (response.status === 401) {
        window.location.replace("/admin/giris");
        return;
      }
      if (!response.ok || !data.success) throw new Error(data.error || "Randevu arşivlenemedi.");
      if (selected?.id === appointment.id) setSelected(null);
      setNotice(data.message || "Randevu arşive alındı.");
      if (appointments.length === 1 && page > 1) setPage((current) => Math.max(1, current - 1));
      else await loadAppointments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Randevu arşivlenirken bir hata oluştu.");
    } finally {
      setArchivingId("");
    }
  }

  async function restoreAppointment(appointment: Appointment) {
    if (savingId || archivingId) return;
    const confirmed = window.confirm(
      `${appointment.fullName} adlı hastanın randevusunu arşivden geri yüklemek istiyor musun?`,
    );
    if (!confirmed) return;

    setArchivingId(appointment.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ id: appointment.id }),
      });
      const data = (await response.json()) as ApiResponse;
      if (response.status === 401) {
        window.location.replace("/admin/giris");
        return;
      }
      if (!response.ok || !data.success) throw new Error(data.error || "Randevu geri yüklenemedi.");
      setNotice(data.message || "Randevu arşivden geri yüklendi.");
      if (appointments.length === 1 && page > 1) setPage((current) => Math.max(1, current - 1));
      else await loadAppointments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Randevu geri yüklenirken bir hata oluştu.");
    } finally {
      setArchivingId("");
    }
  }

  async function saveAppointment() {
    if (!selected || savingId || archivingId) return;
    setSavingId(selected.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/appointments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ id: selected.id, status: editStatus, adminNote: editNote }),
      });
      const data = (await response.json()) as ApiResponse;
      if (response.status === 401) {
        window.location.replace("/admin/giris");
        return;
      }
      if (!response.ok || !data.success) throw new Error(data.error || "Randevu güncellenemedi.");
      setNotice("Randevu başarıyla güncellendi.");
      setSelected(null);
      await loadAppointments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Randevu kaydedilirken bir hata oluştu.");
    } finally {
      setSavingId("");
    }
  }

  async function createAppointment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (creating) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    setCreating(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/appointments", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as ApiResponse;
      if (response.status === 401) {
        window.location.replace("/admin/giris");
        return;
      }
      if (!response.ok || !data.success) throw new Error(data.error || "Randevu talebi eklenemedi.");
      if (!data.appointment) throw new Error("Kaydedilen randevu bilgisi alınamadı.");
      form.reset();
      setShowCreateForm(false);
      setNotice("Randevu talebi listeye eklendi.");
      setShowArchived(false);
      setFilter("ALL");
      setSearch("");
      setSearchInput("");
      setPage(1);
      const listResponse = await fetch("/api/admin/appointments?page=1&status=ALL", {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const listData = (await listResponse.json()) as ApiResponse;
      if (listResponse.ok && listData.success) {
        setAppointments(listData.appointments ?? []);
        setCounts(listData.counts ?? emptyCounts);
        setTotal(listData.pagination?.total ?? 0);
        setTotalPages(Math.max(1, listData.pagination?.totalPages ?? 1));
      } else {
        setAppointments([data.appointment]);
        setCounts({ ...emptyCounts, ALL: 1, [data.appointment.status]: 1 });
        setTotal(1);
        setTotalPages(1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Randevu talebi eklenemedi.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <AdminShell title="Randevular">
      <div className="space-y-7">
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-blue-600">
              <Activity size={15} /> {readAdminBrand().siteName}
            </div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Randevu Yönetimi</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              {showArchived
                ? "Arşivlenmiş randevuları inceleyebilir ve aktif randevu listesine geri yükleyebilirsiniz."
                : "Hasta randevularını görüntüleyin, durumlarını güncelleyin ve yönetici notlarını yönetin. İhtiyaç duyulmayan kayıtları işlem geçmişini koruyarak arşivleyebilirsiniz."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!showArchived && (
              <button type="button" onClick={() => { setShowCreateForm(true); setError(""); setNotice(""); }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
                <Plus size={16} /> Yeni Randevu Talebi
              </button>
            )}
            {!showArchived && (
              <button type="button" onClick={() => void exportAppointmentsToExcel()} disabled={exporting}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60">
                {exporting ? <LoaderCircle size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
                {exporting ? "Excel hazırlanıyor..." : "Excel'e Aktar"}
              </button>
            )}
            <button type="button" onClick={() => void loadAppointments()} disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50">
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Yenile
            </button>
          </div>
        </header>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => switchView(false)} aria-pressed={!showArchived}
            className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${!showArchived ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-700"}`}>
            Aktif Randevular
          </button>
          <button type="button" onClick={() => switchView(true)} aria-pressed={showArchived}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${showArchived ? "border-amber-200 bg-amber-50 text-amber-800" : "border-slate-200 bg-white text-slate-700"}`}>
            <Archive size={16} /> Arşivlenen Randevular
          </button>
        </div>

        {notice && <div role="status" aria-live="polite" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}
        {error && <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Hatayı kapat" className="rounded p-1 hover:bg-rose-400/10"><X size={16} /></button></div>}

        {showCreateForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget && !creating) setShowCreateForm(false); }}>
            <form onSubmit={createAppointment} className="my-auto w-full max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-7">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div><h2 className="text-xl font-semibold text-slate-900">Yeni randevu talebi</h2><p className="mt-1 text-sm text-slate-500">Bilgileri girerek aktif listeye kayıt ekleyin.</p></div>
                <button type="button" onClick={() => setShowCreateForm(false)} disabled={creating} aria-label="Formu kapat" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-50"><X size={17} /></button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Ad soyad</span><input name="fullName" required minLength={2} maxLength={120} autoComplete="name" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500" /></label>
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Telefon</span><input name="phone" type="tel" required maxLength={25} autoComplete="tel" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500" /></label>
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">E-posta (isteğe bağlı)</span><input name="email" type="email" maxLength={254} autoComplete="email" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500" /></label>
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Durum</span><select name="status" defaultValue="PENDING" className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm outline-none focus:border-blue-500">{filters.filter((item) => item.value !== "ALL").map((item) => <option key={item.value} value={item.value}>{statusLabels[item.value as AppointmentStatus]}</option>)}</select></label>
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Talep edilen tarih</span><input name="preferredDate" type="date" required className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500" /></label>
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">Talep edilen saat</span><input name="preferredTime" type="time" required className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500" /></label>
                <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-medium text-slate-700">Talep notu (isteğe bağlı)</span><textarea name="message" maxLength={1000} rows={3} className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500" /></label>
                <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-medium text-slate-700">Yönetici notu (isteğe bağlı)</span><textarea name="adminNote" maxLength={1000} rows={2} className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500" /></label>
              </div>
              {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setShowCreateForm(false)} disabled={creating} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Vazgeç</button>
                <button type="submit" disabled={creating} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{creating ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={16} />}{creating ? "Ekleniyor..." : "Talebi Ekle"}</button>
              </div>
            </form>
          </div>
        )}

        {!showArchived && (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {filters.map((item) => (
              <button key={item.value} type="button" onClick={() => chooseFilter(item.value)} aria-pressed={filter === item.value}
                className={`rounded-2xl border p-4 text-left transition ${filter === item.value ? "border-blue-200 bg-blue-50 shadow-lg shadow-blue-100" : "border-slate-200 bg-white hover:border-slate-400"}`}>
                <span className="block text-xs leading-5 text-slate-500">{item.label}</span>
                <span className="mt-2 block text-2xl font-semibold tabular-nums">{counts[item.value]}</span>
                {filter === item.value && <span className="mt-2 block h-1 w-8 rounded-full bg-cyan-400" />}
              </button>
            ))}
          </section>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold">{showArchived ? "Arşivlenen Randevular" : "Randevu kayıtları"}</h2>
              <p className="mt-1 text-sm text-slate-500">{total} kayıt bulundu</p>
            </div>
            <form onSubmit={searchAppointments} className="flex w-full gap-2 sm:max-w-md">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-blue-400">
                <Search size={17} className="shrink-0 text-slate-500" />
                <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Ad, telefon veya e-posta..." maxLength={100} aria-label="Ad, telefon veya e-posta ile ara" className="min-w-0 flex-1 bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-500" />
              </div>
              <button type="submit" className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700">Ara</button>
            </form>
            <label className="flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-slate-600">
              Tarihe göre filtrele
              <input type="date" value={dateFilter} onChange={(event) => { setDateFilter(event.target.value); setPage(1); setSelected(null); }} aria-label="Randevu tarihine göre filtrele" className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500" />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr>
                <th className="px-5 py-4 font-medium">Hasta</th><th className="px-5 py-4 font-medium">Randevu tarihi</th><th className="px-5 py-4 font-medium">İletişim</th><th className="px-5 py-4 font-medium">Durum</th><th className="px-5 py-4 font-medium">{showArchived ? "Arşiv tarihi" : "Kayıt tarihi"}</th><th className="px-5 py-4 text-right font-medium">İşlem</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="px-5 py-16 text-center"><LoaderCircle className="mx-auto mb-3 animate-spin text-blue-600" size={25} /><span className="text-slate-500">Randevular yükleniyor...</span></td></tr>
                ) : appointments.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-16 text-center"><CalendarDays className="mx-auto mb-3 text-slate-500" size={30} /><p className="font-medium text-slate-700">{showArchived ? "Arşivlenmiş randevu bulunamadı" : "Randevu bulunamadı"}</p><p className="mt-1 text-sm text-slate-500">Filtreyi değiştirebilir veya farklı bir arama yapabilirsiniz.</p></td></tr>
                ) : appointments.map((appointment) => (
                  <tr key={appointment.id} className="transition hover:bg-slate-50">
                    <td className="px-5 py-4"><div className="font-medium text-slate-900">{appointment.fullName}</div>{appointment.email && <div className="mt-1 text-xs text-slate-500">{appointment.email}</div>}</td>
                    <td className="px-5 py-4"><div className="flex items-center gap-2 text-slate-800"><CalendarDays size={15} className="text-blue-600" />{formatDate(appointment.preferredDate)}</div><div className="mt-1 flex items-center gap-2 text-xs text-slate-500"><Clock3 size={13} />{appointment.preferredTime}</div></td>
                    <td className="px-5 py-4"><a href={`tel:${appointment.phone}`} className="inline-flex items-center gap-2 text-slate-700 hover:text-blue-700"><Phone size={14} className="text-blue-600" />{appointment.phone}</a></td>
                    <td className="px-5 py-4"><span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyle(appointment.status)}`}>{statusLabels[appointment.status]}</span></td>
                    <td className="px-5 py-4 text-xs text-slate-500">{showArchived && appointment.archivedAt ? formatDateTime(appointment.archivedAt) : formatDateTime(appointment.createdAt)}</td>
                    <td className="px-5 py-4"><div className="flex items-center justify-end gap-2">
                      {showArchived ? (
                        <>
                          <button type="button" onClick={() => void restoreAppointment(appointment)} disabled={Boolean(archivingId) || Boolean(savingId)} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50">
                            {archivingId === appointment.id ? <LoaderCircle size={14} className="animate-spin" /> : <RefreshCw size={14} />}{archivingId === appointment.id ? "Geri yükleniyor..." : "Arşivden Geri Yükle"}
                          </button>
                          <button type="button" onClick={() => void deleteAppointment(appointment)} disabled={Boolean(archivingId) || Boolean(savingId)} aria-label={`${appointment.fullName} randevusunu kalıcı sil`} title="Randevuyu kalıcı sil" className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 transition hover:border-rose-300 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50">
                            {archivingId === appointment.id ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}{archivingId === appointment.id ? "Siliniyor..." : "Sil"}
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={() => openAppointment(appointment)} disabled={Boolean(archivingId) || Boolean(savingId)} className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50">Detay / Düzenle</button>
                          <button type="button" onClick={() => void archiveAppointment(appointment)} disabled={Boolean(archivingId) || Boolean(savingId)} aria-label={`${appointment.fullName} randevusunu arşivle`} title="Randevuyu arşive al" className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:border-amber-300 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50">
                            {archivingId === appointment.id ? <LoaderCircle size={14} className="animate-spin" /> : <Archive size={14} />}{archivingId === appointment.id ? "Arşivleniyor..." : "Arşivle"}
                          </button>
                          <button type="button" onClick={() => void deleteAppointment(appointment)} disabled={Boolean(archivingId) || Boolean(savingId)} aria-label={`${appointment.fullName} randevusunu kalıcı sil`} title="Randevuyu kalıcı sil" className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 transition hover:border-rose-300 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50">
                            {archivingId === appointment.id ? <LoaderCircle size={14} className="animate-spin" /> : <Trash2 size={14} />}{archivingId === appointment.id ? "Siliniyor..." : "Sil"}
                          </button>
                        </>
                      )}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">Sayfa {page} / {totalPages} · Sayfa başına 20 kayıt</p>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={16} />Önceki</button>
              <button type="button" disabled={page >= totalPages || loading} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40">Sonraki<ChevronRight size={16} /></button>
            </div>
          </footer>
        </section>

        <div className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15} className="text-blue-600" />Randevu değişiklikleri yönetici API&apos;si üzerinden kaydedilir. Arşivlenen randevular ve işlem kayıtları veritabanında korunur.</div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="appointment-dialog-title" className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 sm:p-6"><div><p className="text-xs font-semibold uppercase tracking-widest text-blue-600">Randevu detayı</p><h2 id="appointment-dialog-title" className="mt-2 text-xl font-semibold text-slate-900">{selected.fullName}</h2><p className="mt-1 text-sm text-slate-500">Oluşturulma: {formatDateTime(selected.createdAt)}</p></div><button type="button" onClick={() => setSelected(null)} aria-label="Detayı kapat" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></header>
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs text-slate-500">Telefon</p><a href={`tel:${selected.phone}`} className="mt-2 flex items-center gap-2 font-medium text-slate-900 hover:text-blue-700"><Phone size={15} className="text-blue-600" />{selected.phone}</a></div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs text-slate-500">E-posta</p><p className="mt-2 break-words font-medium text-slate-900">{selected.email || "Belirtilmemiş"}</p></div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2"><p className="text-xs text-slate-500">Talep edilen randevu</p><p className="mt-2 font-medium text-slate-900">{formatDate(selected.preferredDate)} · {selected.preferredTime}</p></div>
              {selected.message && <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2"><p className="flex items-center gap-2 text-xs text-slate-500"><MessageSquare size={14} />Hasta mesajı</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">{selected.message}</p></div>}
              <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-medium text-slate-700">Randevu durumu</span><select value={editStatus} onChange={(event) => setEditStatus(event.target.value as AppointmentStatus)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-cyan-500">{filters.filter((item) => item.value !== "ALL").map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
              <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-medium text-slate-700">Yönetici notu</span><textarea value={editNote} onChange={(event) => setEditNote(event.target.value)} maxLength={1000} rows={4} placeholder="Dahili notunuzu yazın..." className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-900 outline-none placeholder:text-slate-500 focus:border-cyan-500" /><span className="mt-1 block text-right text-xs text-slate-500">{editNote.length}/1000</span></label>
            </div>
            <footer className="flex flex-col-reverse gap-3 border-t border-slate-200 p-5 sm:flex-row sm:justify-end sm:p-6"><button type="button" onClick={() => setSelected(null)} className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100">Vazgeç</button><button type="button" onClick={() => void saveAppointment()} disabled={savingId === selected.id || Boolean(archivingId)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">{savingId === selected.id ? <LoaderCircle size={17} className="animate-spin" /> : <Check size={17} />}{savingId === selected.id ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}</button></footer>
          </section>
        </div>
      )}
    </AdminShell>
  );
}
