"use client";

import { useRef, useState, type ChangeEvent } from "react";

type Props = {
  label: string;
  value: string | null;
  uploadUrl: string;
  onChange: (url: string | null) => void;
  disabled?: boolean;
  hint?: string;
  note?: string;
};

export default function ImageUploadField({ label, value, uploadUrl, onChange, disabled = false, hint, note }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    if (file.size === 0) {
      setError("Seçtiğiniz dosya boş.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Görsel en fazla 5 MB olabilir.");
      event.target.value = "";
      return;
    }
    const formData = new FormData();
    formData.append("file", file);
    setUploading(true);
    try {
      const response = await fetch(uploadUrl, { method: "POST", body: formData });
      const payload: { success?: boolean; imageUrl?: string; error?: string } = await response.json();
      if (!response.ok || !payload.success || typeof payload.imageUrl !== "string") {
        throw new Error(payload.error || "Görsel yüklenemedi.");
      }
      onChange(payload.imageUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Görsel yüklenirken bir hata oluştu.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div>
      <p className="mb-2 block text-sm font-semibold text-slate-700">{label}</p>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-24 w-40 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt={label} data-testid="image-preview" className="h-full w-full object-contain" />
          ) : (
            <span className="text-xs text-slate-400">Görsel yok</span>
          )}
        </div>
        <div className="flex flex-col items-start gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            aria-label={`${label} dosyası`}
            onChange={handleSelect}
            disabled={disabled || uploading}
          />
          <button
            type="button"
            disabled={disabled || uploading}
            onClick={() => inputRef.current?.click()}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Yükleniyor..." : value ? "Görseli değiştir" : "Görsel yükle"}
          </button>
          {value && (
            <button
              type="button"
              disabled={disabled || uploading}
              onClick={() => onChange(null)}
              className="rounded-lg px-4 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
            >
              Kaldır
            </button>
          )}
        </div>
      </div>
      {hint && <p className="mt-2 text-xs text-slate-400">{hint}</p>}
      {note && <p role="status" className="mt-2 text-xs font-medium text-amber-700">{note}</p>}
      {error && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
