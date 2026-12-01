@extends('layouts.admin')
@section('page_title', 'Randevu Yönetimi')
@section('content')
<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
    <div class="flex gap-2">
        <select id="filter-status" class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="">Tüm Durumlar</option>
            <option value="PENDING">Bekliyor</option>
            <option value="CONFIRMED">Onaylandı</option>
            <option value="COMPLETED">Tamamlandı</option>
            <option value="CANCELLED">İptal</option>
        </select>
        <button onclick="loadAppointments()" class="rounded-lg bg-[#0a3a82] px-4 py-2 text-sm font-semibold text-white">Filtrele</button>
    </div>
    <a href="/api/admin/appointments/export" class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">Excel (.xlsx) İndir</a>
</div>

<div class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
    <table class="w-full text-left text-sm">
        <thead class="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
                <th class="px-4 py-3">Ad Soyad</th>
                <th class="px-4 py-3">Telefon</th>
                <th class="px-4 py-3">Tarih</th>
                <th class="px-4 py-3">Not</th>
                <th class="px-4 py-3">Durum</th>
                <th class="px-4 py-3 text-right">İşlem</th>
            </tr>
        </thead>
        <tbody id="appointments-body">
            <tr><td colspan="6" class="px-4 py-6 text-center text-slate-500">Yükleniyor...</td></tr>
        </tbody>
    </table>
</div>
@endsection

@push('scripts')
<script>
async function loadAppointments() {
    const status = document.getElementById('filter-status').value;
    const qs = status ? '?status=' + encodeURIComponent(status) : '';
    const tbody = document.getElementById('appointments-body');
    try {
        const res = await adminFetch('/api/admin/appointments' + qs);
        const rows = res.data || res.appointments || [];
        if (!rows.length) {
            tbody.innerHTML = '<tr><td colspan="6" class="px-4 py-6 text-center text-slate-500">Kayıt bulunamadı.</td></tr>';
            return;
        }
        tbody.innerHTML = rows.map(a => `
            <tr class="border-b last:border-0">
                <td class="px-4 py-3 font-semibold">${a.fullName || ''}</td>
                <td class="px-4 py-3">${a.phone || ''}</td>
                <td class="px-4 py-3">${(a.preferredDate || '').slice(0,10)}</td>
                <td class="px-4 py-3 max-w-xs truncate">${a.notes || '-'}</td>
                <td class="px-4 py-3">
                    <select onchange="updateStatus('${a.id}', this.value)" class="rounded border border-slate-300 px-2 py-1 text-xs font-semibold">
                        ${['PENDING','CONFIRMED','COMPLETED','CANCELLED'].map(s => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                </td>
                <td class="px-4 py-3 text-right">
                    <button onclick="archiveItem('${a.id}')" class="rounded bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200">Arşivle</button>
                </td>
            </tr>
        `).join('');
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="6" class="px-4 py-4 text-red-600">${e.message}</td></tr>`;
    }
}
async function updateStatus(id, status) {
    try {
        await adminFetch('/api/admin/appointments', { method: 'PATCH', body: JSON.stringify({ id, status }) });
    } catch (e) { alert(e.message); loadAppointments(); }
}
async function archiveItem(id) {
    if (!confirm('Bu randevuyu arşivlemek istiyor musunuz?')) return;
    try {
        await adminFetch('/api/admin/appointments/' + id + '/archive', { method: 'PATCH' });
        loadAppointments();
    } catch (e) { alert(e.message); }
}
loadAppointments();
</script>
@endpush
