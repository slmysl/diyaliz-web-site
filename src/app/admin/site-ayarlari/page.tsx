
"use client";

import { useEffect, useState } from "react";
import AdminShell from "../AdminShell";

type SiteSettings = {
  id: string;
  siteName: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  mapUrl: string | null;
  workingHours: string | null;
  updatedAt: string;
};

type SettingsForm = {
  siteName: string;
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
  workingHours: string;
};

const initialForm: SettingsForm = {
  siteName: "Afyon Can Diyaliz",
  phone: "",
  email: "",
  address: "",
  mapUrl: "",
  workingHours: "",
};

async function fetchSiteSettings(): Promise<SiteSettings> {
  const response = await fetch("/api/admin/site-settings", { cache: "no-store" });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Site ayarları yüklenemedi.");
  }
  return data.settings as SiteSettings;
}

export default function SiteSettingsPage() {
  const [form, setForm] = useState<SettingsForm>(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSiteSettings()
      .then((settings) => {
        if (!active) return;
        setError("");
        setForm({
          siteName: settings.siteName ?? "",
          phone: settings.phone ?? "",
          email: settings.email ?? "",
          address: settings.address ?? "",
          mapUrl: settings.mapUrl ?? "",
          workingHours: settings.workingHours ?? "",
        });
        setLastUpdated(settings.updatedAt ?? null);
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

  const updateField = (field: keyof SettingsForm, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.siteName.trim()) {
      setError("Site adı zorunludur.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          siteName: form.siteName,
          phone: form.phone,
          email: form.email,
          address: form.address,
          mapUrl: form.mapUrl,
          workingHours: form.workingHours,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Ayarlar kaydedilemedi.");
      }

      setSuccess("Site ayarları başarıyla kaydedildi.");
      setLastUpdated(data.settings.updatedAt ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Kaydetme sırasında bir hata oluştu.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Site Ayarları"
      description="Web sitenizin genel bilgilerini ve iletişim detaylarını yönetin."
    >
      <div className="space-y-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Genel site bilgileri
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Burada yaptığınız değişiklikler kaydedilerek site ayarlarına işlenir.
            </p>
          </div>

          {lastUpdated && (
            <p className="text-xs text-slate-400">
              Son güncelleme:{" "}
              {new Date(lastUpdated).toLocaleString("tr-TR")}
            </p>
          )}
        </div>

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

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-sm">
            Site ayarları yükleniyor...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <SettingsSection
              title="Kurumsal bilgiler"
              description="Web sitenizin temel kimlik ve iletişim bilgileri."
            >
              <div className="grid gap-5 md:grid-cols-2">
                <FormField label="Site adı" required>
                  <input
                    type="text"
                    maxLength={150}
                    required
                    value={form.siteName}
                    onChange={(event) =>
                      updateField("siteName", event.target.value)
                    }
                    placeholder="Afyon Can Diyaliz"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Telefon numarası">
                  <input
                    type="tel"
                    maxLength={50}
                    value={form.phone}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                    placeholder="Örn. 0272 000 00 00"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="E-posta adresi">
                  <input
                    type="email"
                    maxLength={254}
                    value={form.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    placeholder="info@afyoncandiyaliz.com"
                    className={inputClass}
                  />
                </FormField>

                <FormField label="Google Maps bağlantısı">
                  <input
                    type="url"
                    maxLength={2000}
                    value={form.mapUrl}
                    onChange={(event) =>
                      updateField("mapUrl", event.target.value)
                    }
                    placeholder="https://maps.google.com/..."
                    className={inputClass}
                  />
                  <p className="mt-2 text-xs text-slate-400">
                    Harita konumunun paylaşım bağlantısını girebilirsiniz.
                  </p>
                </FormField>

                <div className="md:col-span-2">
                  <FormField label="Açık adres">
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={form.address}
                      onChange={(event) =>
                        updateField("address", event.target.value)
                      }
                      placeholder="Kurumun açık adresini yazın..."
                      className={inputClass + " resize-y"}
                    />
                  </FormField>
                </div>
              </div>
            </SettingsSection>

            <SettingsSection
              title="Çalışma saatleri"
              description="Ziyaretçilerinizin kurum çalışma saatlerini öğrenebilmesi için bilgileri girin."
            >
              <FormField label="Çalışma saatleri açıklaması">
                <textarea
                  rows={5}
                  maxLength={2000}
                  value={form.workingHours}
                  onChange={(event) =>
                    updateField("workingHours", event.target.value)
                  }
                  placeholder={
                    "Örn.\nPazartesi - Cuma: 08:00 - 18:00\nCumartesi: 08:00 - 13:00\nPazar: Kapalı"
                  }
                  className={inputClass + " resize-y"}
                />
                <p className="mt-2 text-xs text-slate-400">
                  Satır satır yazabilirsiniz. Girilen satır sonları korunur.
                </p>
              </FormField>
            </SettingsSection>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:px-6">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Değişiklikleri kaydet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Güncel bilgiler veritabanına kaydedilir.
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Kaydediliyor..." : "Ayarları kaydet"}
              </button>
            </div>
          </form>
        )}
      </div>
    </AdminShell>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>

      <div className="p-5 sm:p-7">{children}</div>
    </section>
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
