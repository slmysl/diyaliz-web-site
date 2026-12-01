@extends('layouts.admin')
@section('page_title', 'Profilim')
@section('content')
<form id="profile-form" class="max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
    <div id="profile-msg" class="hidden rounded-lg p-3 text-sm font-medium"></div>
    <div>
        <label class="block text-sm font-semibold text-slate-700">Ad Soyad</label>
        <input type="text" name="name" value="{{ auth()->user()?->name }}" required class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
    </div>
    <div>
        <label class="block text-sm font-semibold text-slate-700">E-posta</label>
        <input type="email" name="email" value="{{ auth()->user()?->email }}" required class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
    </div>
    <div>
        <label class="block text-sm font-semibold text-slate-700">Yeni Şifre (değiştirmek istemiyorsanız boş bırakın)</label>
        <input type="password" name="newPassword" minlength="8" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
    </div>
    <button type="submit" class="rounded-lg bg-[#0a3a82] px-6 py-2.5 text-sm font-bold text-white">Güncelle</button>
</form>
@endsection

@push('scripts')
<script>
document.getElementById('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const msg = document.getElementById('profile-msg');
    const payload = Object.fromEntries(new FormData(form).entries());
    if (!payload.newPassword) delete payload.newPassword;
    try {
        await adminFetch('/api/admin/profile', { method: 'PATCH', body: JSON.stringify(payload) });
        msg.className = 'rounded-lg p-3 text-sm font-medium bg-emerald-50 text-emerald-800';
        msg.textContent = 'Profiliniz güncellendi.';
        msg.classList.remove('hidden');
    } catch (err) {
        msg.className = 'rounded-lg p-3 text-sm font-medium bg-red-50 text-red-800';
        msg.textContent = err.message;
        msg.classList.remove('hidden');
    }
});
</script>
@endpush
