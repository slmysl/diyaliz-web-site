@extends('layouts.admin')
@section('page_title', 'Blog Yazıları')
@section('content')
<div class="grid gap-6 lg:grid-cols-3">
    <form id="blog-form" class="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
        <h2 class="text-base font-bold text-slate-900">Yeni Blog Yazısı</h2>
        <input type="text" name="title" placeholder="Başlık *" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <input type="text" name="excerpt" placeholder="Kısa Özet" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <textarea name="content" rows="6" placeholder="İçerik (HTML veya metin) *" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
        <select name="status" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="PUBLISHED">Yayınla</option>
            <option value="DRAFT">Taslak</option>
        </select>
        <input type="file" id="blog-cover" accept="image/*" class="w-full text-xs">
        <button type="submit" class="w-full rounded-lg bg-[#0a3a82] py-2 text-sm font-bold text-white">Kaydet</button>
    </form>

    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
        <h2 class="mb-4 text-base font-bold text-slate-900">Yazılar</h2>
        <div id="blog-list" class="space-y-3 text-sm text-slate-600">Yükleniyor...</div>
    </div>
</div>
@endsection

@push('scripts')
<script>
async function loadPosts() {
    const el = document.getElementById('blog-list');
    try {
        const res = await adminFetch('/api/admin/blog');
        const items = res.data || res.posts || [];
        el.innerHTML = items.length ? items.map(p => `
            <div class="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-3">
                <div>
                    <div class="font-bold text-slate-900">${p.title}</div>
                    <div class="text-xs text-slate-500">${p.status} · /blog/${p.slug}</div>
                </div>
                <button onclick="deletePost('${p.id}')" class="rounded bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100">Sil</button>
            </div>
        `).join('') : '<p>Henüz yazı yok.</p>';
    } catch (e) { el.innerHTML = `<p class="text-red-600">${e.message}</p>`; }
}

document.getElementById('blog-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = Object.fromEntries(new FormData(form).entries());
    const file = document.getElementById('blog-cover').files[0];
    try {
        if (file) {
            const fd = new FormData();
            fd.append('file', file);
            const up = await adminFetch('/api/admin/blog/upload', { method: 'POST', body: fd });
            payload.coverImageUrl = up.url || up.data?.url || '';
        }
        await adminFetch('/api/admin/blog', { method: 'POST', body: JSON.stringify(payload) });
        form.reset();
        loadPosts();
    } catch (err) { alert(err.message); }
});

async function deletePost(id) {
    if (!confirm('Bu yazıyı silmek istiyor musunuz?')) return;
    try { await adminFetch('/api/admin/blog/' + id, { method: 'DELETE' }); loadPosts(); } catch (e) { alert(e.message); }
}
loadPosts();
</script>
@endpush
