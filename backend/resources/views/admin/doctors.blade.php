@extends('layouts.admin')
@section('page_title', 'Doktorlar')
@section('content')
<div class="grid gap-6 lg:grid-cols-3">
    <form id="doctor-form" class="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
        <h2 class="text-base font-bold text-slate-900">Yeni Doktor Ekle</h2>
        <input type="text" name="name" placeholder="Ad Soyad *" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <input type="text" name="title" placeholder="Unvan (ör. Uzm. Dr.) *" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <input type="text" name="specialty" placeholder="Uzmanlık Alanı" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <textarea name="bio" rows="3" placeholder="Kısa Özgeçmiş" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
        <input type="file" id="doctor-photo" accept="image/*" class="w-full text-xs">
        <button type="submit" class="w-full rounded-lg bg-[#0a3a82] py-2 text-sm font-bold text-white">Kaydet</button>
    </form>

    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
        <h2 class="mb-4 text-base font-bold text-slate-900">Doktor Listesi</h2>
        <div id="doctors-list" class="space-y-3 text-sm text-slate-600">Yükleniyor...</div>
    </div>
</div>
@endsection

@push('scripts')
<script>
async function loadDoctors() {
    const el = document.getElementById('doctors-list');
    try {
        const res = await adminFetch('/api/admin/doctors');
        const items = res.data || res.doctors || [];
        el.innerHTML = items.length ? items.map(d => `
            <div class="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-3">
                <div class="flex items-center gap-3">
                    ${d.photoUrl ? `<img src="${d.photoUrl}" class="h-12 w-12 rounded-lg object-cover">` : ''}
                    <div>
                        <div class="font-bold text-slate-900">${d.title || ''} ${d.name}</div>
                        <div class="text-xs text-slate-500">${d.specialty || ''}</div>
                    </div>
                </div>
                <button onclick="deleteDoctor('${d.id}')" class="rounded bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100">Sil</button>
            </div>
        `).join('') : '<p>Henüz doktor eklenmemiş.</p>';
    } catch (e) { el.innerHTML = `<p class="text-red-600">${e.message}</p>`; }
}

document.getElementById('doctor-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.isPublished = true;
    const file = document.getElementById('doctor-photo').files[0];
    try {
        if (file) {
            const fd = new FormData();
            fd.append('file', file);
            const up = await adminFetch('/api/admin/doctors/upload', { method: 'POST', body: fd });
            payload.photoUrl = up.url || up.data?.url || '';
        }
        await adminFetch('/api/admin/doctors', { method: 'POST', body: JSON.stringify(payload) });
        form.reset();
        loadDoctors();
    } catch (err) { alert(err.message); }
});

async function deleteDoctor(id) {
    if (!confirm('Doktor kaydını silmek istiyor musunuz?')) return;
    try { await adminFetch('/api/admin/doctors/' + id, { method: 'DELETE' }); loadDoctors(); } catch (e) { alert(e.message); }
}
loadDoctors();
</script>
@endpush
