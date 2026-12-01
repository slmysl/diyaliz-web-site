@extends('layouts.admin')
@section('page_title', 'Genel Bakış')
@section('content')
<div id="dash-stats" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div class="text-xs font-semibold text-slate-500">Yükleniyor...</div></div>
</div>

<div class="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
    <div class="flex items-center justify-between">
        <h2 class="text-base font-bold text-slate-900">Son Randevu Talepleri</h2>
        <a href="/admin/randevular" class="text-xs font-bold text-[#0a3a82] hover:underline">Tümünü Yönet →</a>
    </div>
    <div id="dash-recent" class="mt-4 overflow-x-auto text-sm text-slate-600">Yükleniyor...</div>
</div>
@endsection

@push('scripts')
<script>
(async () => {
    try {
        const res = await adminFetch('/api/admin/dashboard');
        const d = res.data || res;
        const stats = [
            ['Bekleyen Randevu', d.pendingAppointments ?? d.counts?.pendingAppointments ?? 0],
            ['Toplam Randevu', d.totalAppointments ?? d.counts?.totalAppointments ?? 0],
            ['Doktorlar', d.totalDoctors ?? d.counts?.doctors ?? 0],
            ['Blog Yazıları', d.totalPosts ?? d.counts?.blogPosts ?? 0],
        ];
        document.getElementById('dash-stats').innerHTML = stats.map(([label, val]) => `
            <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">${label}</div>
                <div class="mt-2 text-3xl font-extrabold text-[#0a3a82]">${val}</div>
            </div>
        `).join('');

        const recent = d.recentAppointments || [];
        document.getElementById('dash-recent').innerHTML = recent.length
            ? `<table class="w-full text-left text-sm"><thead><tr class="border-b text-xs text-slate-500"><th class="py-2">Hasta</th><th>Telefon</th><th>Tarih</th><th>Durum</th></tr></thead><tbody>` +
              recent.map(a => `<tr class="border-b last:border-0"><td class="py-2.5 font-semibold">${a.fullName || ''}</td><td>${a.phone || ''}</td><td>${(a.preferredDate || '').slice(0,10)}</td><td><span class="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#0a3a82]">${a.status || ''}</span></td></tr>`).join('') +
              `</tbody></table>`
            : '<p class="text-slate-500">Henüz randevu talebi yok.</p>';
    } catch (e) {
        document.getElementById('dash-stats').innerHTML = `<div class="col-span-full rounded-lg bg-red-50 p-4 text-sm text-red-700">${e.message}</div>`;
    }
})();
</script>
@endpush
