@extends('layouts.admin')
@section('page_title', 'Yöneticiler')
@section('content')
<div class="grid gap-6 lg:grid-cols-3">
    <form id="user-form" class="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
        <h2 class="text-base font-bold text-slate-900">Yeni Yönetici Ekle</h2>
        <input type="text" name="name" placeholder="Ad Soyad *" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <input type="email" name="email" placeholder="E-posta *" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <input type="password" name="password" placeholder="Şifre (min 8 karakter) *" required minlength="8" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <select name="role" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="EDITOR">Editör</option>
            <option value="ADMIN">Yönetici</option>
            <option value="SUPER_ADMIN">Süper Yönetici</option>
        </select>
        <button type="submit" class="w-full rounded-lg bg-[#0a3a82] py-2 text-sm font-bold text-white">Oluştur</button>
    </form>

    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
        <h2 class="mb-4 text-base font-bold text-slate-900">Yönetici Listesi</h2>
        <div id="users-list" class="space-y-3 text-sm text-slate-600">Yükleniyor...</div>
    </div>
</div>
@endsection

@push('scripts')
<script>
async function loadUsers() {
    const el = document.getElementById('users-list');
    try {
        const res = await adminFetch('/api/admin/users');
        const items = res.data || res.users || [];
        el.innerHTML = items.length ? items.map(u => `
            <div class="flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-3">
                <div>
                    <div class="font-bold text-slate-900">${u.name} <span class="ml-1 rounded bg-slate-100 px-2 py-0.5 text-xs">${u.role}</span></div>
                    <div class="text-xs text-slate-500">${u.email}</div>
                </div>
                <button onclick="deleteUser('${u.id}')" class="rounded bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">Sil</button>
            </div>
        `).join('') : '<p>Yönetici bulunamadı.</p>';
    } catch (e) { el.innerHTML = `<p class="text-red-600">${e.message}</p>`; }
}

document.getElementById('user-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
        await adminFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
        form.reset();
        loadUsers();
    } catch (err) { alert(err.message); }
});

async function deleteUser(id) {
    if (!confirm('Yöneticiyi silmek istiyor musunuz?')) return;
    try { await adminFetch('/api/admin/users/' + id, { method: 'DELETE' }); loadUsers(); } catch (e) { alert(e.message); }
}
loadUsers();
</script>
@endpush
