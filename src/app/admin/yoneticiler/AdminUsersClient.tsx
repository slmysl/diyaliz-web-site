
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminShell from "../AdminShell";
import RolePermissionsPanel from "./RolePermissionsPanel";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock3,
  Edit3,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";

type AdminRole = "SUPER_ADMIN" | "ADMIN" | "EDITOR";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

type AdminUsersResponse = {
  admins: AdminUser[];
  currentAdminId: string;
};

async function fetchAdminUsers(): Promise<AdminUsersResponse> {
  const response = await fetch("/api/admin/users", {
    method: "GET",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  const responseText = await response.text();
  let result: {
    success?: boolean;
    error?: string;
    admins?: AdminUser[];
    currentAdminId?: string;
  };

  try {
    result = JSON.parse(responseText);
  } catch {
    console.error("Yönetici API JSON yerine farklı yanıt döndürdü:", {
      status: response.status,
      url: response.url,
      response: responseText.slice(0, 1000),
    });
    throw new Error(
      `Yönetici API'si JSON döndürmedi. HTTP ${response.status}. API adresini ve sunucu hatasını kontrol edin.`,
    );
  }

  if (!response.ok || !result.success) {
    throw new Error(result.error || `API isteği başarısız. HTTP ${response.status}`);
  }

  return {
    admins: result.admins || [],
    currentAdminId: result.currentAdminId || "",
  };
}

type AdminForm = {
  name: string;
  email: string;
  password: string;
  role: AdminRole;
};

const EMPTY_FORM: AdminForm = {
  name: "",
  email: "",
  password: "",
  role: "ADMIN",
};

const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: "Süper Yönetici",
  ADMIN: "Yönetici",
  EDITOR: "Editör",
};

const ROLE_STYLES: Record<AdminRole, string> = {
  SUPER_ADMIN: "bg-violet-50 text-violet-700 ring-violet-200",
  ADMIN: "bg-blue-50 text-blue-700 ring-blue-200",
  EDITOR: "bg-amber-50 text-amber-700 ring-amber-200",
};

function formatDate(value: string | null) {
  if (!value) return "Henüz giriş yapılmadı";

  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function YoneticilerPage({ adminRole }: { adminRole: "SUPER_ADMIN" | "ADMIN" }) {
  const canManage = adminRole === "SUPER_ADMIN";
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [currentAdminId, setCurrentAdminId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUser | null>(null);
  const [form, setForm] = useState<AdminForm>(EMPTY_FORM);

  const loadAdmins = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await fetchAdminUsers();
      setAdmins(result.admins);
      setCurrentAdminId(result.currentAdminId);
    } catch (err) {
      console.error("Yönetici listesi yükleme hatası:", err);
      setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminUsers()
      .then((result) => {
        if (!active) return;
        setError("");
        setAdmins(result.admins);
        setCurrentAdminId(result.currentAdminId);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Yönetici listesi yükleme hatası:", err);
        setError(err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeCount = admins.filter((admin) => admin.isActive).length;
  const inactiveCount = admins.length - activeCount;
  const superAdminCount = admins.filter(
    (admin) => admin.role === "SUPER_ADMIN" && admin.isActive,
  ).length;

  const filteredAdmins = useMemo(() => {
    return admins.filter((admin) => {
      const searchMatch =
        admin.name.toLocaleLowerCase("tr").includes(search.toLocaleLowerCase("tr")) ||
        admin.email.toLocaleLowerCase("tr").includes(search.toLocaleLowerCase("tr"));

      const roleMatch =
        roleFilter === "ALL" || admin.role === roleFilter;

      const statusMatch =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && admin.isActive) ||
        (statusFilter === "INACTIVE" && !admin.isActive);

      return searchMatch && roleMatch && statusMatch;
    });
  }, [admins, search, roleFilter, statusFilter]);

  function openCreateModal() {
    setEditingAdmin(null);
    setForm(EMPTY_FORM);
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEditModal(admin: AdminUser) {
    setEditingAdmin(admin);
    setForm({
      name: admin.name,
      email: admin.email,
      password: "",
      role: admin.role,
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingAdmin(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim() || !form.email.trim()) {
      setError("Ad soyad ve e-posta alanları zorunludur.");
      return;
    }

    if (!editingAdmin && form.password.length < 10) {
      setError("Yeni yönetici şifresi en az 10 karakter olmalıdır.");
      return;
    }

    if (form.password && form.password.length < 10) {
      setError("Yeni şifre en az 10 karakter olmalıdır.");
      return;
    }

    if (
      editingAdmin &&
      editingAdmin.id === currentAdminId &&
      editingAdmin.role !== form.role
    ) {
      setError("Kendi yönetici rolünüzü değiştiremezsiniz.");
      return;
    }

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
    };

    if (form.password) {
      payload.password = form.password;
    }

    setSaving(true);

    try {
      const response = await fetch(
        editingAdmin
          ? `/api/admin/users/${editingAdmin.id}`
          : "/api/admin/users",
        {
          method: editingAdmin ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "İşlem tamamlanamadı.");
      }

      setSuccess(result.message);
      setModalOpen(false);
      setEditingAdmin(null);
      setForm(EMPTY_FORM);

      await loadAdmins();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "İşlem sırasında bir hata oluştu.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(admin: AdminUser) {
    if (admin.id === currentAdminId) {
      setError("Kendi hesabınızı pasife alamazsınız.");
      return;
    }

    const confirmed = window.confirm(
      admin.isActive
        ? `${admin.name} isimli yöneticiyi pasife almak istiyor musunuz?`
        : `${admin.name} isimli yöneticiyi tekrar aktifleştirmek istiyor musunuz?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/admin/users/${admin.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isActive: !admin.isActive,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Hesap durumu değiştirilemedi.");
      }

      setSuccess(result.message);
      await loadAdmins();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Hesap durumu değiştirilemedi.",
      );
    }
  }

  async function deleteAdmin(admin: AdminUser) {
    if (!canManage || admin.id === currentAdminId) return;
    if (!window.confirm(`${admin.name} isimli yöneticiyi silmek istiyor musunuz?`)) return;

    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/admin/users/${admin.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Yönetici silinemedi.");
      setSuccess(result.message || "Yönetici silindi.");
      await loadAdmins();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Yönetici silinemedi.");
    }
  }

  return (
    <AdminShell
      title="Yöneticiler"
      description="Yönetim paneli kullanıcılarını ve yetkilerini buradan kontrol edebilirsiniz."
      adminName={canManage ? "Süper Yönetici" : "Yönetici"}
      roleLabel={adminRole}
    >
      <div className="space-y-7">

        {/* ÜST BAŞLIK */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Users size={21} />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Yönetici Yönetimi
                </h2>
                <p className="text-sm text-slate-500">
                  Sistem kullanıcılarını yönetin.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
      onClick={() => {
        setLoading(true);
        setError("");
        void loadAdmins();
      }}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              Yenile
            </button>

            {canManage && <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800"
            >
              <UserPlus size={17} />
              Yeni Yönetici
            </button>}
          </div>
        </div>

        {/* BİLDİRİMLER */}
        {error && !modalOpen && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              className="ml-auto"
              aria-label="Bildirimi kapat"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {success && !modalOpen && (
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <CheckCircle2 size={19} />
            <span>{success}</span>
            <button
              type="button"
              onClick={() => setSuccess("")}
              className="ml-auto"
              aria-label="Bildirimi kapat"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* İSTATİSTİKLER */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Toplam Yönetici"
            value={admins.length}
            icon={<Users size={21} />}
            iconClass="bg-blue-50 text-blue-700"
          />
          <StatCard
            title="Aktif Hesaplar"
            value={activeCount}
            icon={<UserCheck size={21} />}
            iconClass="bg-emerald-50 text-emerald-700"
          />
          <StatCard
            title="Pasif Hesaplar"
            value={inactiveCount}
            icon={<UserX size={21} />}
            iconClass="bg-slate-100 text-slate-600"
          />
          <StatCard
            title="Aktif Süper Yönetici"
            value={superAdminCount}
            icon={<ShieldCheck size={21} />}
            iconClass="bg-violet-50 text-violet-700"
          />
        </div>

        {/* GÜVENLİK BİLGİSİ */}
        <div className="flex flex-col gap-3 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 sm:flex-row sm:items-center">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Süper Yönetici Yetkisi
            </h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Yönetici hesapları yalnızca süper yöneticiler tarafından
              oluşturulabilir ve düzenlenebilir. Son aktif süper yönetici
              hesabı devre dışı bırakılamaz.
            </p>
          </div>
        </div>

        {canManage && <RolePermissionsPanel />}

        {/* FİLTRELER */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 lg:grid-cols-[1fr_190px_190px]">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Ad veya e-posta ile ara..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="ALL">Tüm Roller</option>
              <option value="SUPER_ADMIN">Süper Yönetici</option>
              <option value="ADMIN">Yönetici</option>
              <option value="EDITOR">Editör</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="ALL">Tüm Durumlar</option>
              <option value="ACTIVE">Aktif</option>
              <option value="INACTIVE">Pasif</option>
            </select>
          </div>
        </div>

        {/* YÖNETİCİ TABLOSU */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-bold text-slate-900">
                Yönetici Listesi
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {filteredAdmins.length} yönetici listeleniyor
              </p>
            </div>
            <span className="text-xs font-medium text-slate-400">
              Afyon Can Diyaliz
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 size={28} className="animate-spin text-blue-700" />
              <p className="text-sm">Yöneticiler yükleniyor...</p>
            </div>
          ) : filteredAdmins.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Users size={26} />
              </div>
              <h3 className="mt-4 font-semibold text-slate-800">
                Yönetici bulunamadı
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Arama veya filtre kriterlerinizi değiştirebilirsiniz.
              </p>
            </div>
          ) : (
            <>
              {/* MASAÜSTÜ TABLO */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[900px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Yönetici</th>
                      <th className="px-5 py-4 font-semibold">Rol</th>
                      <th className="px-5 py-4 font-semibold">Durum</th>
                      <th className="px-5 py-4 font-semibold">Son Giriş</th>
                      <th className="px-5 py-4 font-semibold">Kayıt Tarihi</th>
                      <th className="px-5 py-4 text-right font-semibold">İşlemler</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredAdmins.map((admin) => (
                      <tr
                        key={admin.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700">
                              {admin.name.charAt(0).toLocaleUpperCase("tr")}
                            </div>
                            <div className="min-w-0">
                              <p className="flex items-center gap-2 truncate text-sm font-semibold text-slate-900">
                                {admin.name}
                                {admin.id === currentAdminId && (
                                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                    SİZ
                                  </span>
                                )}
                              </p>
                              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                <Mail size={12} />
                                {admin.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${ROLE_STYLES[admin.role]}`}>
                            <Shield size={13} />
                            {ROLE_LABELS[admin.role]}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge active={admin.isActive} />
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          {formatDate(admin.lastLoginAt)}
                        </td>

                        <td className="px-5 py-4 text-xs text-slate-500">
                          {formatDate(admin.createdAt)}
                        </td>

                        <td className="px-5 py-4">
                          {canManage && <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(admin)}
                              title="Düzenle"
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <Edit3 size={16} />
                            </button>

                            <button
                              type="button"
                              onClick={() => void toggleStatus(admin)}
                              disabled={admin.id === currentAdminId}
                              title={
                                admin.id === currentAdminId
                                  ? "Kendi hesabınızı değiştiremezsiniz"
                                  : admin.isActive
                                    ? "Pasife al"
                                    : "Aktifleştir"
                              }
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Activity size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteAdmin(admin)}
                              disabled={admin.id === currentAdminId}
                              title={admin.id === currentAdminId ? "Kendi hesabınızı silemezsiniz" : "Yöneticiyi sil"}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBİL LİSTE */}
              <div className="divide-y divide-slate-100 lg:hidden">
                {filteredAdmins.map((admin) => (
                  <div key={admin.id} className="space-y-4 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700">
                          {admin.name.charAt(0).toLocaleUpperCase("tr")}
                        </div>
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                            {admin.name}
                            {admin.id === currentAdminId && (
                              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                                SİZ
                              </span>
                            )}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-500">
                            {admin.email}
                          </p>
                        </div>
                      </div>
                      <StatusBadge active={admin.isActive} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${ROLE_STYLES[admin.role]}`}>
                        {ROLE_LABELS[admin.role]}
                      </span>

                      {canManage && <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(admin)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                        >
                          <Edit3 size={14} />
                          Düzenle
                        </button>
                        <button
                          type="button"
                          onClick={() => void toggleStatus(admin)}
                          disabled={admin.id === currentAdminId}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-30"
                        >
                          <Activity size={14} />
                          {admin.isActive ? "Pasife Al" : "Aktifleştir"}
                        </button>
                        <button type="button" onClick={() => void deleteAdmin(admin)} disabled={admin.id === currentAdminId} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-30">
                          <Trash2 size={14} /> Sil
                        </button>
                      </div>}
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs text-slate-500">
                      <div>
                        <p className="mb-1 flex items-center gap-1 font-semibold text-slate-400">
                          <Clock3 size={12} />
                          Son giriş
                        </p>
                        {formatDate(admin.lastLoginAt)}
                      </div>
                      <div>
                        <p className="mb-1 flex items-center gap-1 font-semibold text-slate-400">
                          <Clock3 size={12} />
                          Kayıt tarihi
                        </p>
                        {formatDate(admin.createdAt)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* YÖNETİCİ EKLE / DÜZENLE MODALI */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  {editingAdmin ? <Edit3 size={20} /> : <UserPlus size={20} />}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">
                    {editingAdmin ? "Yöneticiyi Düzenle" : "Yeni Yönetici"}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Yönetici hesap bilgilerini girin.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {error && (
                <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle size={18} className="shrink-0" />
                  {error}
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Ad Soyad
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="Yöneticinin adı ve soyadı"
                  className="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  E-posta Adresi
                </label>
                <input
                  type="email"
                  required
                  maxLength={254}
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  placeholder="ornek@afyoncandiyaliz.com"
                  className="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  {editingAdmin ? "Yeni Şifre" : "Şifre"}
                </label>
                <div className="relative">
                  <KeyRound
                    size={17}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="password"
                    required={!editingAdmin}
                    minLength={10}
                    maxLength={200}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) =>
                      setForm({ ...form, password: event.target.value })
                    }
                    placeholder={
                      editingAdmin
                        ? "Değiştirmek istemiyorsanız boş bırakın"
                        : "En az 10 karakter"
                    }
                    className="h-12 w-full rounded-xl border border-slate-200 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                {editingAdmin && (
                  <p className="mt-2 text-xs text-slate-500">
                    Şifreyi değiştirmek istemiyorsanız bu alanı boş bırakın.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Yönetici Rolü
                </label>
                <select
                  value={form.role}
                  disabled={
                    editingAdmin?.id === currentAdminId
                  }
                  onChange={(event) =>
                    setForm({
                      ...form,
                      role: event.target.value as AdminRole,
                    })
                  }
                  className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                >
                  <option value="ADMIN">Yönetici</option>
                  <option value="EDITOR">Editör</option>
                  <option value="SUPER_ADMIN">Süper Yönetici</option>
                </select>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Süper yönetici tüm yönetim yetkilerine sahiptir. Diğer
                  rollerin izinleri mevcut API yetkilendirmelerine bağlıdır.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Vazgeç
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Kaydediliyor...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      {editingAdmin ? "Değişiklikleri Kaydet" : "Yönetici Oluştur"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

function StatCard({
  title,
  value,
  icon,
  iconClass,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconClass}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
      Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      Pasif
    </span>
  );
}
