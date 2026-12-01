"use client";

import { useState } from "react";
import AdminShell from "../AdminShell";

type Profile = {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "ADMIN" | "EDITOR";
};

export default function ProfileForm({ initialProfile }: { initialProfile: Profile }) {
  const [name, setName] = useState(initialProfile.name);
  const [email, setEmail] = useState(initialProfile.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const body: Record<string, string> = { name, email };
      if (currentPassword || newPassword) {
        body.currentPassword = currentPassword;
        body.newPassword = newPassword;
      }
      const response = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Profil güncellenemedi.");
      setName(result.profile.name);
      setEmail(result.profile.email);
      setCurrentPassword("");
      setNewPassword("");
      setSuccess("Profiliniz güncellendi.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Profil güncellenemedi.");
    } finally {
      setSaving(false);
    }
  }

  const roleLabel = initialProfile.role === "SUPER_ADMIN" ? "Süper Yönetici" : initialProfile.role === "ADMIN" ? "Yönetici" : "Editör";

  return (
    <AdminShell title="Profilim" description="Kişisel bilgilerinizi ve şifrenizi güncelleyin.">
      <form onSubmit={saveProfile} className="max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">Rolünüz: <strong>{roleLabel}</strong></div>
        {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}
        <label className="block text-sm font-semibold text-slate-700">Ad soyad<input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label>
        <label className="block text-sm font-semibold text-slate-700">E-posta<input required type="email" maxLength={190} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label>
        <div className="border-t border-slate-100 pt-5">
          <h2 className="font-semibold text-slate-900">Şifre değiştir</h2>
          <p className="mt-1 text-sm text-slate-500">Şifreyi değiştirmiyorsanız bu alanları boş bırakın.</p>
          <label className="mt-4 block text-sm font-semibold text-slate-700">Mevcut şifre<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label>
          <label className="mt-4 block text-sm font-semibold text-slate-700">Yeni şifre<input type="password" minLength={10} maxLength={200} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label>
        </div>
        <button disabled={saving} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{saving ? "Kaydediliyor..." : "Değişiklikleri kaydet"}</button>
      </form>
    </AdminShell>
  );
}
