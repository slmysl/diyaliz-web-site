@extends('layouts.admin')
@section('page_title', 'Galeri')
@section('content')
<div class="grid gap-6 lg:grid-cols-3">
    <form id="gallery-form" class="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
        <h2 class="text-base font-bold text-slate-900">Yeni Görsel Ekle</h2>
        <input type="text" name="title" placeholder="Başlık *" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <input type="text" name="description" placeholder="Açıklama" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <input type="file" id="gallery-file" accept="image/*" required class="w-full text-xs">
        <button type="submit" class="w-full rounded-lg bg-[#0a3a82] py-2 text-sm font-bold text-white">Yükle ve Kaydet</button>
    </form>

    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
        <h2 class="mb-4 text-base font-bold text-slate-900">Galeri Görselleri</h2>
        <div id="gallery-list" class="grid gap-4 sm:grid-cols-2 text-sm text-slate-600">Yükleniyor...</div>
    </div>
</div>
@endsection

@push('scripts')
<script>
async function loadGallery() {
    const el = document.getElementById('gallery-list');
    try {
        const res = await adminFetch('/api/admin/gallery');
        const items = res.data || res.images || [];
        el.innerHTML = items.length ? items.map(g => `
            <div class="overflow-hidden rounded-lg border border-slate-200">
                <img src="${g.imageUrl}" class="aspect-[4/3] w-full object-cover">
                <div class="flex items-center justify-between p-3">
                    <span class="truncate font-semibold text-slate-900">${g.title}</span>
                    <button onclick="deleteImg('${g.id}')" class="rounded bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">Sil</button>
                </div>
            </div>
        `).join('') : '<p>Henüz görsel yok.</p>';
    } catch (e) { el.innerHTML = `<p class="text-red-600">${e.message}</p>`; }
}

document.getElementById('gallery-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const file = document.getElementById('gallery-file').files[0];
    if (!file) return;
    try {
        const fd = new FormData();
        fd.append('file', file);
        const up = await adminFetch('/api/admin/gallery/upload', { method: 'POST', body: fd });
        const payload = Object.fromEntries(new FormData(form).entries());
        payload.imageUrl = up.url || up.data?.url || '';
        payload.isPublished = true;
        await adminFetch('/api/admin/gallery', { method: 'POST', body: JSON.stringify(payload) });
        form.reset();
        loadGallery();
    } catch (err) { alert(err.message); }
});

async function deleteImg(id) {
    if (!confirm('Görseli silmek istiyor musunuz?')) return;
    try { await adminFetch('/api/admin/gallery/' + id, { method: 'DELETE' }); loadGallery(); } catch (e) { alert(e.message); }
}
loadGallery();
</script>
@endpush
