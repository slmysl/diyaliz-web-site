
"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LockKeyhole,
  Save,
  ShieldCheck,
} from "lucide-react";

type ManagedRole = "ADMIN" | "EDITOR";

type PermissionMap = Record<string, boolean>;

type PermissionGroup = {
  title: string;
  description: string;
  items: {
    key: string;
    label: string;
  }[];
};

const GROUPS: PermissionGroup[] = [
  {
    title: "Randevu Yönetimi",
    description: "Hasta randevu talepleri ve işlem geçmişi.",
    items: [
      { key: "appointments.view", label: "Randevuları görüntüleme" },
      { key: "appointments.create", label: "Randevu talebi ekleme" },
      { key: "appointments.updateStatus", label: "Randevu durumunu değiştirme" },
      { key: "appointments.manageNotes", label: "Yönetici notlarını düzenleme" },
      { key: "appointments.archive", label: "Randevu arşivleme" },
      { key: "appointments.delete", label: "Randevuyu kalıcı silme" },
      { key: "appointments.restore", label: "Arşivden geri yükleme" },
      { key: "appointments.export", label: "Randevu listesi dışa aktarma" },
    ],
  },
  {
    title: "Doktor Yönetimi",
    description: "Doktor profilleri ve fotoğrafları.",
    items: [
      { key: "doctors.view", label: "Doktorları görüntüleme" },
      { key: "doctors.create", label: "Doktor ekleme" },
      { key: "doctors.edit", label: "Doktor bilgilerini düzenleme" },
      { key: "doctors.delete", label: "Doktor silme" },
      { key: "doctors.upload", label: "Doktor fotoğrafı yükleme" },
    ],
  },
  {
    title: "Blog Yönetimi",
    description: "Blog yazıları ve yapay zekâ araçları.",
    items: [
      { key: "blog.view", label: "Blog yazılarını görüntüleme" },
      { key: "blog.create", label: "Blog yazısı oluşturma" },
      { key: "blog.edit", label: "Blog yazısı düzenleme" },
      { key: "blog.publish", label: "Blog yazısı yayınlama" },
      { key: "blog.delete", label: "Blog yazısı silme" },
      { key: "blog.upload", label: "Blog kapak görseli yükleme" },
      { key: "blog.generate", label: "Yapay zekâ ile yazı oluşturma" },
      { key: "blog.analyze", label: "Yapay zekâ ile içerik analizi" },
    ],
  },
  {
    title: "Galeri Yönetimi",
    description: "Fotoğraf ve görsel içerikleri.",
    items: [
      { key: "gallery.view", label: "Galeriyi görüntüleme" },
      { key: "gallery.create", label: "Galeriye görsel ekleme" },
      { key: "gallery.edit", label: "Galeri görselini düzenleme" },
      { key: "gallery.delete", label: "Galeri görselini silme" },
      { key: "gallery.upload", label: "Görsel yükleme" },
    ],
  },
  {
    title: "Sıkça Sorulan Sorular",
    description: "SSS içeriklerinin yönetimi.",
    items: [
      { key: "faq.view", label: "SSS listesini görüntüleme" },
      { key: "faq.create", label: "Soru ve cevap ekleme" },
      { key: "faq.edit", label: "Soru ve cevap düzenleme" },
      { key: "faq.delete", label: "Soru ve cevap silme" },
    ],
  },
  {
    title: "Site Ayarları",
    description: "Kurumsal iletişim ve genel site bilgileri.",
    items: [
      { key: "site-settings.view", label: "Site ayarlarını görüntüleme" },
      { key: "site-settings.edit", label: "Site ayarlarını değiştirme" },
      { key: "site-settings.upload", label: "Site görsellerini yükleme" },
    ],
  },
  {
    title: "Sayfa Yönetimi",
    description: "Hakkımızda, misyon ve amaç sayfaları.",
    items: [
      { key: "pages.view", label: "Sayfaları görüntüleme" },
      { key: "pages.edit", label: "Sayfaları düzenleme" },
      { key: "pages.upload", label: "Sayfa görseli yükleme" },
    ],
  },
  {
    title: "Merkez Yönetimi",
    description: "Diyaliz merkezleri ve şubeler.",
    items: [
      { key: "centers.view", label: "Merkezleri görüntüleme" },
      { key: "centers.create", label: "Merkez ekleme" },
      { key: "centers.edit", label: "Merkez düzenleme" },
      { key: "centers.delete", label: "Merkez silme" },
    ],
  },
  {
    title: "Şema Yönetimi",
    description: "Kurumsal faaliyet ve organizasyon şemaları.",
    items: [
      { key: "diagrams.view", label: "Şemaları görüntüleme" },
      { key: "diagrams.edit", label: "Şemaları düzenleme" },
    ],
  },
];

function createEmptyPermissions(): PermissionMap {
  const result: PermissionMap = {};

  for (const group of GROUPS) {
    for (const item of group.items) {
      result[item.key] = false;
    }
  }

  return result;
}

export default function RolePermissionsPanel() {
  const [role, setRole] = useState<ManagedRole>("ADMIN");
  const [permissions, setPermissions] = useState<
    Record<ManagedRole, PermissionMap>
  >({
    ADMIN: createEmptyPermissions(),
    EDITOR: createEmptyPermissions(),
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadPermissions() {
    try {
      const response = await fetch("/api/admin/role-permissions", {
        method: "GET",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Yetkiler yüklenemedi.");
      }

      setPermissions({
        ADMIN: {
          ...createEmptyPermissions(),
          ...(result.permissions?.ADMIN ?? {}),
        },
        EDITOR: {
          ...createEmptyPermissions(),
          ...(result.permissions?.EDITOR ?? {}),
        },
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Yetkiler yüklenemedi.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) return loadPermissions();
    });
    return () => {
      active = false;
    };
  }, []);

  function togglePermission(key: string) {
    setPermissions((current) => ({
      ...current,
      [role]: {
        ...current[role],
        [key]: !current[role][key],
      },
    }));

    setSuccess("");
  }

  function toggleGroup(group: PermissionGroup, checked: boolean) {
    setPermissions((current) => {
      const updated = { ...current[role] };

      for (const item of group.items) {
        updated[item.key] = checked;
      }

      return {
        ...current,
        [role]: updated,
      };
    });

    setSuccess("");
  }

  async function savePermissions() {
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/role-permissions", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          role,
          permissions: permissions[role],
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Yetkiler kaydedilemedi.");
      }

      setPermissions((current) => ({
        ...current,
        [role]: {
          ...createEmptyPermissions(),
          ...result.permissions,
        },
      }));

      setSuccess(result.message || "Yetkiler başarıyla kaydedildi.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Yetkiler kaydedilemedi.",
      );
    } finally {
      setSaving(false);
    }
  }

  const selectedPermissions = permissions[role];

  const selectedCount = Object.values(selectedPermissions).filter(
    Boolean,
  ).length;

  const totalCount = Object.keys(selectedPermissions).length;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <ShieldCheck size={22} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              Rol ve Yetki Yönetimi
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Her rolün erişebileceği işlemleri belirleyin.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ADMIN", "EDITOR"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setRole(item);
                setError("");
                setSuccess("");
              }}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                role === item
                  ? "bg-slate-900 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {item === "ADMIN" ? "Yönetici" : "Editör"}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5 p-5">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {role === "ADMIN" ? "Yönetici izinleri" : "Editör izinleri"}
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Bu role sahip tüm aktif hesaplar aynı izinleri kullanır.
            </p>
          </div>

          <div className="text-sm font-bold text-blue-800">
            {selectedCount} / {totalCount} izin açık
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-500">
            <Loader2 size={22} className="animate-spin text-blue-700" />
            İzinler yükleniyor...
          </div>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {GROUPS.map((group) => {
              const enabledCount = group.items.filter(
                (item) => selectedPermissions[item.key],
              ).length;

              const allEnabled = enabledCount === group.items.length;

              return (
                <div
                  key={group.title}
                  className="overflow-hidden rounded-xl border border-slate-200"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/80 p-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {group.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-500">
                        {group.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => toggleGroup(group, !allEnabled)}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      {allEnabled ? "Tümünü Kapat" : "Tümünü Aç"}
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 px-4">
                    {group.items.map((item) => (
                      <label
                        key={item.key}
                        className="flex cursor-pointer items-center justify-between gap-3 py-3"
                      >
                        <span className="text-sm text-slate-700">
                          {item.label}
                        </span>

                        <input
                          type="checkbox"
                          checked={Boolean(selectedPermissions[item.key])}
                          disabled={saving}
                          onChange={() => togglePermission(item.key)}
                          className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-blue-700 accent-blue-700 focus:ring-blue-500"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2 text-xs leading-5 text-slate-500">
            <LockKeyhole size={15} className="shrink-0" />
            Süper Yönetici bu izin ayarlarından etkilenmez.
          </p>

          <button
            type="button"
            onClick={() => void savePermissions()}
            disabled={loading || saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Kaydediliyor...
              </>
            ) : (
              <>
                <Save size={17} />
                {role === "ADMIN" ? "Yönetici Yetkilerini Kaydet" : "Editör Yetkilerini Kaydet"}
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
