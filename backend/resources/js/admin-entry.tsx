import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AdminShell from '@/app/admin/AdminShell';
import RandevularPage from '@/app/admin/randevular/page';
import DoktorlarPage from '@/app/admin/doktorlar/page';
import BlogPage from '@/app/admin/blog/page';
import GaleriPage from '@/app/admin/galeri/page';
import SssPage from '@/app/admin/sss/page';
import SemalarPage from '@/app/admin/semalar/page';
import SayfalarPage from '@/app/admin/sayfalar/page';
import MerkezlerPage from '@/app/admin/merkezler/page';
import SiteAyarlariPage from '@/app/admin/site-ayarlari/page';
import AdminUsersClient from '@/app/admin/yoneticiler/AdminUsersClient';
import ProfileForm from '@/app/admin/profilim/ProfileForm';
import { getAdminRoleLabel } from '@/lib/admin-role-label';

// Patch window.fetch so all original /api/* calls carry Laravel CSRF + session cookies
const originalFetch = window.fetch.bind(window);
window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url.startsWith('/api/') || url.startsWith('/sanctum/')) {
        const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
        // /api/admin/logout yalnızca ayrı bir ön yüz kaynağını kabul eder (eski Next.js kurulumu);
        // panel Laravel'den sunulduğunda çıkış, CSRF korumalı web rotasından yapılır.
        if (url === '/api/admin/logout') return logoutThroughWebRoute(csrf);
        const headers = new Headers(init?.headers || {});
        if (!headers.has('X-CSRF-TOKEN') && csrf) headers.set('X-CSRF-TOKEN', csrf);
        if (!headers.has('X-Requested-With')) headers.set('X-Requested-With', 'XMLHttpRequest');
        if (!headers.has('Accept')) headers.set('Accept', 'application/json');
        return originalFetch(input, { ...init, credentials: 'same-origin', headers });
    }
    return originalFetch(input, init);
};

async function logoutThroughWebRoute(csrf: string): Promise<Response> {
    const json = (body: object, status: number) =>
        new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    const response = await originalFetch('/admin/cikis', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSRF-TOKEN': csrf, 'X-Requested-With': 'XMLHttpRequest', Accept: 'text/html' },
    });
    if (response.ok) return json({ success: true }, 200);
    if (response.status === 419) {
        return json({ success: false, error: 'Oturum süresi dolmuş. Sayfayı yenileyip tekrar deneyin.' }, 419);
    }
    return json({ success: false, error: 'Çıkış yapılırken bir hata oluştu.' }, response.status);
}

type BootUser = {
    id: string;
    name: string;
    email: string;
    role: string;
};

function DashboardPage({ user }: { user: BootUser }) {
    const [data, setData] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetch('/api/admin/dashboard', { cache: 'no-store' })
            .then((r) => r.json())
            .then((res) => setData(res.data || res))
            .catch((err) => setError(err?.message || 'Veriler yüklenemedi.'));
    }, []);

    const stats = data
        ? [
              { label: 'Bekleyen Randevular', value: data.pendingAppointments ?? data.counts?.pendingAppointments ?? 0, href: '/admin/randevular' },
              { label: 'Toplam Randevu', value: data.totalAppointments ?? data.counts?.totalAppointments ?? 0, href: '/admin/randevular' },
              { label: 'Aktif Doktorlar', value: data.publishedDoctors ?? data.totalDoctors ?? data.counts?.doctors ?? 0, href: '/admin/doktorlar' },
              { label: 'Yayınlanan Blog', value: data.publishedPosts ?? data.totalPosts ?? data.counts?.blogPosts ?? 0, href: '/admin/blog' },
              { label: 'Galeri Görselleri', value: data.totalGallery ?? data.counts?.gallery ?? 0, href: '/admin/galeri' },
              { label: 'SSS Kayıtları', value: data.totalFaqs ?? data.counts?.faqs ?? 0, href: '/admin/sss' },
          ]
        : [];

    const recent = data?.recentAppointments || [];

    return (
        <AdminShell
            title="Genel Bakış"
            description="Merkez operasyonları ve içerik özetini buradan takip edebilirsiniz."
            adminName={user.name}
            roleLabel={getAdminRoleLabel(user.role as any) || 'Yönetim'}
        >
            {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stats.map((s) => (
                    <a
                        key={s.label}
                        href={s.href}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow"
                    >
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{s.label}</p>
                        <p className="mt-2 text-3xl font-extrabold text-slate-900">{s.value}</p>
                    </a>
                ))}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">Son Randevu Talepleri</h2>
                    <a href="/admin/randevular" className="text-sm font-semibold text-blue-700 hover:underline">
                        Tümünü Gör →
                    </a>
                </div>
                <div className="mt-4 overflow-x-auto">
                    {recent.length === 0 ? (
                        <p className="text-sm text-slate-500">Henüz randevu talebi bulunmuyor.</p>
                    ) : (
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b text-xs uppercase text-slate-500">
                                    <th className="py-2">Hasta</th>
                                    <th className="py-2">Telefon</th>
                                    <th className="py-2">Tarih</th>
                                    <th className="py-2">Durum</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recent.map((a: any) => (
                                    <tr key={a.id} className="border-b last:border-0">
                                        <td className="py-3 font-semibold text-slate-900">{a.fullName}</td>
                                        <td className="py-3 text-slate-600">{a.phone}</td>
                                        <td className="py-3 text-slate-600">{String(a.preferredDate || '').slice(0, 10)}</td>
                                        <td className="py-3">
                                            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                                                {a.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </AdminShell>
    );
}

const rootEl = document.getElementById('admin-root');
if (rootEl) {
    const page = rootEl.getAttribute('data-page') || 'dashboard';
    let user: BootUser = { id: '', name: 'Yönetici', email: '', role: 'ADMIN' };
    try {
        const raw = rootEl.getAttribute('data-user');
        if (raw) user = JSON.parse(raw);
    } catch {
        // fallback
    }

    let content: React.ReactNode = <DashboardPage user={user} />;
    if (page === 'appointments') content = <RandevularPage />;
    else if (page === 'doctors') content = <DoktorlarPage />;
    else if (page === 'blog') content = <BlogPage />;
    else if (page === 'gallery') content = <GaleriPage />;
    else if (page === 'faq') content = <SssPage />;
    else if (page === 'diagrams') content = <SemalarPage />;
    else if (page === 'pages') content = <SayfalarPage />;
    else if (page === 'centers') content = <MerkezlerPage />;
    else if (page === 'settings') content = <SiteAyarlariPage />;
    else if (page === 'users') {
        // AdminUsersClient ve ProfileForm kendi AdminShell'lerini çizer; burada tekrar sarmalanmaz.
        content =
            user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' ? (
                <AdminUsersClient adminRole={user.role} />
            ) : (
                <AdminShell title="Yönetici Yönetimi">
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
                        Bu sayfaya erişmek için Yönetici veya Süper Yönetici yetkisi gerekiyor.
                    </div>
                </AdminShell>
            );
    } else if (page === 'profile') {
        content = <ProfileForm initialProfile={user as React.ComponentProps<typeof ProfileForm>['initialProfile']} />;
    }

    createRoot(rootEl).render(<React.StrictMode>{content}</React.StrictMode>);
}
