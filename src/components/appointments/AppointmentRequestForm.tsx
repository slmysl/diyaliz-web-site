"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import { fetchWithSanctumCsrf } from "@/lib/api/auth";

export default function AppointmentRequestForm() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [message, setMessage] = useState("");
  const [minDate, setMinDate] = useState("");
  useEffect(() => {
    const today = new Date();
    const localDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    // Tarih, istemci tarafında yüklendikten sonra hesaplanır.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMinDate(localDate);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (loading) return;

    setLoading(true);

    try {
      const response = await fetchWithSanctumCsrf("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          preferredDate,
          preferredTime,
          message,
        }),
      });

      const result = (await response.json()) as {
        success?: boolean;
        error?: string;
      };

      if (!response.ok || !result.success) {
        setError(
          result.error ??
            "Talebiniz gönderilemedi. Lütfen tekrar deneyin.",
        );
        return;
      }

      setSuccess("Randevu talebiniz bize ulaştı. Talebiniz değerlendirildikten sonra sizinle iletişime geçilecektir.");

      setFullName("");
      setPhone("");
      setPreferredDate("");
      setPreferredTime("");
      setMessage("");
    } catch {
      setError(
        "Bağlantı kurulamadı. Lütfen internet bağlantınızı kontrol edip tekrar deneyin.",
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#1e7fd0] focus:ring-2 focus:ring-blue-100";

  return (
    <form onSubmit={handleSubmit} className="mt-5 space-y-3">
      <label className="block">
        <span className="mb-1 block text-[11px] font-semibold text-slate-600">
          Adınız Soyadınız
        </span>
        <input
          name="fullName"
          autoComplete="name"
          required
          minLength={2}
          maxLength={120}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Adınız ve soyadınız"
          className={inputClass}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-[11px] font-semibold text-slate-600">
          Telefon Numaranız
        </span>
        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          required
          maxLength={25}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="05XX XXX XX XX"
          className={inputClass}
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-semibold text-slate-600">
            Tercih Edilen Tarih
          </span>
          <input
            name="preferredDate"
            type="date"
            min={minDate}
            required
            value={preferredDate}
            onChange={(event) => setPreferredDate(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block min-w-0">
          <span className="mb-1 block text-[11px] font-semibold text-slate-600">
            Talep Edilen Saat
          </span>
          <input
            name="preferredTime"
            type="time"
            required
            value={preferredTime}
            onChange={(event) => setPreferredTime(event.target.value)}
            className={inputClass}
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-[11px] font-semibold text-slate-600">
          Eklemek İstediğiniz Not (İsteğe Bağlı)
        </span>
        <textarea
          name="message"
          rows={2}
          maxLength={1000}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Size ulaşmamız için uygun olduğunuz zaman..."
          className={`${inputClass} resize-y`}
        />
      </label>

      <p className="text-[10px] leading-4 text-slate-500">
        Formu göndermeniz randevuyu kesinleştirmez. Talebiniz incelendikten sonra sizinle iletişime geçeceğiz.
      </p>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-xs text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="flex gap-2 rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-between rounded-lg bg-[#0a3a82] px-4 py-3 text-[11px] font-bold text-white transition hover:bg-[#082c64] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="mx-auto flex items-center gap-2">
          {loading && <LoaderCircle className="h-4 w-4 animate-spin" />}
          {loading ? "Gönderiliyor..." : "Randevu Talebi Gönder"}
        </span>

        {!loading && (
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-[#0a3a82]">
            <ArrowRight className="h-2.5 w-2.5" />
          </span>
        )}
      </button>
    </form>
  );
}
