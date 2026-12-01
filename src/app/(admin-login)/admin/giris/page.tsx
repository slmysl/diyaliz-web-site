
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import AdminBrandLogo from "@/components/admin/AdminBrandLogo";
import { prepareSanctumCsrf } from "@/lib/api/auth";

export default function AdminLoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      await prepareSanctumCsrf();
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data: { success?: boolean; error?: string } =
        await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        setError(data.error || "E-posta veya parola hatalı.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError(
        "Sunucuya bağlanılamadı. Lütfen bağlantınızı kontrol edip tekrar deneyin.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen overflow-hidden bg-[#f4f7fb] text-slate-900">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-cyan-200/30 blur-3xl" />
        <div className="absolute -bottom-40 -right-20 h-[30rem] w-[30rem] rounded-full bg-blue-200/30 blur-3xl" />
        <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] [background-size:42px_42px]" />
      </div>

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-7xl items-center gap-12 px-5 py-10 lg:grid-cols-2 lg:px-12">
        <section className="hidden lg:block">
          <div className="inline-flex items-center rounded-2xl border border-white bg-white/80 p-3 shadow-sm backdrop-blur">
            <AdminBrandLogo className="w-[260px]" />
          </div>

          <div className="mt-12 max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-700">
              Yönetim ve içerik sistemi
            </p>
            <h1 className="mt-5 text-5xl font-bold leading-[1.15] tracking-tight text-slate-950">
              Merkezinizin
              <span className="block bg-gradient-to-r from-cyan-600 to-blue-700 bg-clip-text text-transparent">
                dijital yönetimi.
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-8 text-slate-600">
              Randevu taleplerini ve kurumsal içerikleri güvenli yönetim
              panelinden takip edin.
            </p>
          </div>

          <div className="mt-10 grid max-w-lg grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white bg-white/80 p-5 shadow-sm backdrop-blur">
              <ShieldCheck className="text-cyan-700" size={23} />
              <h2 className="mt-4 text-sm font-bold">Güvenli erişim</h2>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Yönetici hesabınızla korunan panel.
              </p>
            </div>
            <div className="rounded-2xl border border-white bg-white/80 p-5 shadow-sm backdrop-blur">
              <Stethoscope className="text-blue-700" size={23} />
              <h2 className="mt-4 text-sm font-bold">Tek merkezden yönetim</h2>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                Randevu ve kurumsal içeriklerin takibi.
              </p>
            </div>
          </div>

          <p className="mt-12 text-xs text-slate-400">
            Afyon Can Diyaliz Merkezi · Yönetim Sistemi
          </p>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="rounded-[2rem] border border-white bg-white/95 p-6 shadow-[0_30px_100px_rgba(15,23,42,0.10)] backdrop-blur sm:p-9">
            <div className="mb-8 lg:hidden">
              <div className="flex flex-col items-start gap-2">
                <AdminBrandLogo className="w-[190px]" />
                <p className="text-xs text-slate-500">Yönetim Paneli</p>
              </div>
            </div>

            <div className="mb-8">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <LockKeyhole size={26} />
              </span>
              <h2 className="mt-6 text-3xl font-bold tracking-tight">
                Hoş geldiniz
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Yönetim paneline devam etmek için hesabınızla giriş yapın.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  E-posta adresi
                </label>
                <div className="relative">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    maxLength={254}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="ornek@merkez.com"
                    className="h-13 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Parola
                </label>
                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    maxLength={200}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Parolanızı girin"
                    className="h-13 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-11 pr-12 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Parolayı gizle" : "Parolayı göster"}
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-5 text-sm font-bold text-white shadow-lg shadow-blue-700/20 transition hover:from-blue-800 hover:to-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    Giriş yapılıyor...
                  </>
                ) : (
                  <>
                    Güvenli giriş yap
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 flex items-start gap-3 border-t border-slate-100 pt-6">
              <ShieldCheck
                size={18}
                className="mt-0.5 shrink-0 text-emerald-600"
              />
              <p className="text-xs leading-5 text-slate-500">
                Bu alan yalnızca yetkili yöneticiler içindir. Oturumunuz
                güvenli şekilde doğrulanır.
              </p>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            © 2026 Afyon Can Diyaliz Merkezi
          </p>
        </section>
      </div>
    </main>
  );
}
