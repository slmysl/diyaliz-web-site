@extends('layouts.admin')
@section('page_title', 'Site Ayarları')
@section('content')
<form id="settings-form" class="max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
    <div id="settings-msg" class="hidden rounded-lg p-3 text-sm font-medium"></div>
    <div>
        <label class="block text-sm font-semibold text-slate-700">Site Adı</label>
        <input type="text" name="siteName" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
        <div>
            <label class="block text-sm font-semibold text-slate-700">Telefon</label>
            <input type="text" name="phone" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-sm font-semibold text-slate-700">E-posta</label>
            <input type="email" name="email" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        </div>
    </div>
    <div>
        <label class="block text-sm font-semibold text-slate-700">Adres</label>
        <textarea name="address" rows="2" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
    </div>
    <button type="submit" class="rounded-lg bg-[#0a3a82] px-6 py-2.5 text-sm font-bold text-white">Ayarları Kaydet</button>
</form>
@endsection

@push('scripts')
<script>
const form = document.getElementById('settings-form');
(async () => {
    try {
        const res = await adminFetch('/api/admin/site-settings');
        const s = res.data || res.settings || res;
        ['siteName','phone','email','address'].forEach(k => { if (form.elements[k] && s[k] != null) form.elements[k].value = s[k]; });
    } catch (e) { console.error(e); }
})();

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('settings-msg');
    try {
        await adminFetch('/api/admin/site-settings', { method: 'PUT', body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
        msg.className = 'rounded-lg p-3 text-sm font-medium bg-emerald-50 text-emerald-800';
        msg.textContent = 'Site ayarları kaydedildi.';
        msg.classList.remove('hidden');
    } catch (err) {
        msg.className = 'rounded-lg p-3 text-sm font-medium bg-red-50 text-red-800';
        msg.textContent = err.message;
        msg.classList.remove('hidden');
    }
});
</script>
@endpush
