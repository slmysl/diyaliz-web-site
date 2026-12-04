
"use client";

import { useEffect, useMemo, useState } from "react";
import AdminShell from "../AdminShell";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { DEFAULT_SITE_NAME } from "@/lib/admin-brand";

type SiteSettings = {
  id: string;
  siteName: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  mapUrl: string | null;
  workingHours: string | null;
  city: string | null;
  logoUrl: string | null;
  heroImageUrl: string | null;
  faviconUrl: string | null;
  brandColor: string;
  seoDescription: string | null;
  heroEyebrow: string | null;
  heroTitle: string | null;
  heroText: string | null;
  features: { title: string; text: string }[];
  centersIntro: string | null;
  updatedAt: string;
};

type Feature = { title: string; text: string };

type SettingsForm = {
  siteName: string;
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
  workingHours: string;
  city: string;
  logoUrl: string | null;
  heroImageUrl: string | null;
  faviconUrl: string | null;
  brandColor: string;
  seoDescription: string;
  heroEyebrow: string;
  heroTitle: string;
  heroText: string;
  features: Feature[];
  centersIntro: string;
};

const UPLOAD_NOTE = "Görsel yüklendi. Değişikliğin sitede görünmesi için Ayarları kaydet'e basın.";
const HEX = /^#[0-9a-fA-F]{6}$/;
const emptyFeatures = (): Feature[] => [0, 1, 2].map(() => ({ title: "", text: "" }));

const initialForm: SettingsForm = {
  siteName: DEFAULT_SITE_NAME,
  phone: "",
  email: "",
  address: "",
  mapUrl: "",
  workingHours: "",
  city: "",
  logoUrl: null,
  heroImageUrl: null,
  faviconUrl: null,
  brandColor: "#0a3a82",
  seoDescription: "",
  heroEyebrow: "",
  heroTitle: "",
  heroText: "",
  features: emptyFeatures(),
  centersIntro: "",
};

function toForm(settings: SiteSettings): SettingsForm {
  const features = emptyFeatures().map((blank, i) => ({
    title: settings.features?.[i]?.title ?? blank.title,
    text: settings.features?.[i]?.text ?? blank.text,
  }));
  return {
    siteName: settings.siteName ?? "",
    phone: settings.phone ?? "",
    email: settings.email ?? "",
    address: settings.address ?? "",
    mapUrl: settings.mapUrl ?? "",
    workingHours: settings.workingHours ?? "",
    city: settings.city ?? "",
    logoUrl: settings.logoUrl ?? null,
    heroImageUrl: settings.heroImageUrl ?? null,
    faviconUrl: settings.faviconUrl ?? null,
    brandColor: settings.brandColor ?? "#0a3a82",
    seoDescription: settings.seoDescription ?? "",
    heroEyebrow: settings.heroEyebrow ?? "",
    heroTitle: settings.heroTitle ?? "",
    heroText: settings.heroText ?? "",
    features,
    centersIntro: settings.centersIntro ?? "",
  };
}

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
  const [baseline, setBaseline] = useState<SettingsForm>(initialForm);
  const [uploaded, setUploaded] = useState<Record<string, boolean>>({});
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSiteSettings()
      .then((settings) => {
        if (!active) return;
        setError("");
        setForm(toForm(settings));
        setBaseline(toForm(settings));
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

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(baseline), [form, baseline]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const onImage = (field: "logoUrl" | "heroImageUrl" | "faviconUrl", url: string | null) => {
    updateField(field, url);
    setUploaded((u) => ({ ...u, [field]: url !== null }));
  };

  const updateField = <K extends keyof SettingsForm>(field: K, value: SettingsForm[K]) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const updateFeature = (index: number, key: keyof Feature, value: string) => {
    setForm((current) => ({
      ...current,
      features: current.features.map((f, i) => (i === index ? { ...f, [key]: value } : f)),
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

    if (!HEX.test(form.brandColor.trim())) {
      setError("Ana renk #rrggbb biçiminde olmalıdır (örn. #0a3a82).");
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
          city: form.city,
          logoUrl: form.logoUrl,
          heroImageUrl: form.heroImageUrl,
          faviconUrl: form.faviconUrl,
          brandColor: form.brandColor.trim().toLowerCase(),
          seoDescription: form.seoDescription,
          heroEyebrow: form.heroEyebrow,
          heroTitle: form.heroTitle,
          heroText: form.heroText,
          features: form.features,
          centersIntro: form.centersIntro,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Ayarlar kaydedilemedi.");
      }

      setSuccess("Site ayarları başarıyla kaydedildi.");
      setBaseline(form);
      setUploaded({});
      setLastUpdated(data.settings.updatedAt ?? null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Kaydetme sırasında bir hata oluştu.",
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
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
                    placeholder="Örn. Örnek Diyaliz Merkezi"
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
                    placeholder="info@ornekdiyaliz.com"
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

            <SettingsSection
              title="Marka"
              description="Logo, görseller, ana renk ve arama motoru açıklaması."
            >
              <div className="grid gap-6 md:grid-cols-2">
                <ImageUploadField
                  label="Logo"
                  value={form.logoUrl}
                  uploadUrl="/api/admin/site-settings/upload"
                  onChange={(url) => onImage("logoUrl", url)}
                  note={uploaded.logoUrl ? UPLOAD_NOTE : undefined}
                  disabled={saving}
                  hint="Boş bırakılırsa nötr bir logo işareti kullanılır."
                />
                <ImageUploadField
                  label="Ana sayfa görseli"
                  value={form.heroImageUrl}
                  uploadUrl="/api/admin/site-settings/upload"
                  onChange={(url) => onImage("heroImageUrl", url)}
                  note={uploaded.heroImageUrl ? UPLOAD_NOTE : undefined}
                  disabled={saving}
                  hint="Boş bırakılırsa ana renkten bir degrade zemin kullanılır."
                />
                <ImageUploadField
                  label="Favicon"
                  value={form.faviconUrl}
                  uploadUrl="/api/admin/site-settings/upload"
                  onChange={(url) => onImage("faviconUrl", url)}
                  note={uploaded.faviconUrl ? UPLOAD_NOTE : undefined}
                  disabled={saving}
                />
                <FormField label="Ana renk">
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      aria-label="Ana renk seçici"
                      value={HEX.test(form.brandColor) ? form.brandColor.toLowerCase() : "#0a3a82"}
                      onChange={(event) => updateField("brandColor", event.target.value)}
                      className="h-11 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                    />
                    <input
                      type="text"
                      maxLength={7}
                      aria-label="Ana renk (hex)"
                      value={form.brandColor}
                      onChange={(event) => updateField("brandColor", event.target.value)}
                      placeholder="#0a3a82"
                      className={inputClass + " max-w-[9rem] font-mono"}
                    />
                    <span
                      data-testid="color-swatch"
                      aria-hidden="true"
                      className="h-11 w-11 rounded-full border border-slate-200 shadow-inner"
                      style={{ backgroundColor: HEX.test(form.brandColor) ? form.brandColor : "transparent" }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    Beyaz zemin üzerinde okunaklı, yeterince koyu bir renk seçin.
                  </p>
                </FormField>
                <FormField label="Şehir">
                  <input
                    type="text"
                    maxLength={80}
                    value={form.city}
                    onChange={(event) => updateField("city", event.target.value)}
                    placeholder="Örn. Ankara"
                    className={inputClass}
                  />
                </FormField>
                <div className="md:col-span-2">
                  <FormField label="Arama motoru açıklaması">
                    <textarea
                      rows={3}
                      maxLength={300}
                      value={form.seoDescription}
                      onChange={(event) => updateField("seoDescription", event.target.value)}
                      className={inputClass + " resize-y"}
                    />
                  </FormField>
                </div>
              </div>
            </SettingsSection>

            <SettingsSection
              title="Ana Sayfa"
              description="Ana sayfanın üst bölümü ve üç öne çıkan kart."
            >
              <div className="grid gap-5 md:grid-cols-2">
                <FormField label="Üst etiket">
                  <input
                    type="text"
                    maxLength={120}
                    value={form.heroEyebrow}
                    onChange={(event) => updateField("heroEyebrow", event.target.value)}
                    className={inputClass}
                  />
                </FormField>
                <FormField label="Ana başlık">
                  <input
                    type="text"
                    maxLength={160}
                    value={form.heroTitle}
                    onChange={(event) => updateField("heroTitle", event.target.value)}
                    className={inputClass}
                  />
                </FormField>
                <div className="md:col-span-2">
                  <FormField label="Açıklama metni">
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={form.heroText}
                      onChange={(event) => updateField("heroText", event.target.value)}
                      className={inputClass + " resize-y"}
                    />
                  </FormField>
                </div>
                {form.features.map((feature, index) => (
                  <div key={index} className="rounded-xl border border-slate-200 p-4 md:col-span-2">
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                      Kart {index + 1}
                    </p>
                    <div className="space-y-3">
                      <input
                        type="text"
                        maxLength={80}
                        aria-label={`Kart ${index + 1} başlığı`}
                        value={feature.title}
                        onChange={(event) => updateFeature(index, "title", event.target.value)}
                        placeholder="Başlık"
                        className={inputClass}
                      />
                      <textarea
                        rows={2}
                        maxLength={300}
                        aria-label={`Kart ${index + 1} metni`}
                        value={feature.text}
                        onChange={(event) => updateFeature(index, "text", event.target.value)}
                        placeholder="Metin"
                        className={inputClass + " resize-y"}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </SettingsSection>

            <SettingsSection
              title="Merkezlerimiz sayfası"
              description="Merkezlerimiz sayfasının üstünde görünen açıklama. Merkezler Merkezler menüsünden yönetilir."
            >
              <FormField label="Üst açıklama">
                <textarea
                  rows={3}
                  maxLength={500}
                  value={form.centersIntro}
                  onChange={(event) => updateField("centersIntro", event.target.value)}
                  className={inputClass + " resize-y"}
                />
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
