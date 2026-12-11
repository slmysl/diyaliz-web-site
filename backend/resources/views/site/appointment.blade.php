@extends('layouts.site')
@section('title', 'Randevu Al | ' . ($siteSettings['siteName'] ?? 'Diyaliz Merkezi'))
@section('content')
<section class="bg-[color:var(--brand-dark)] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Online Randevu Talebi</h1>
        <p class="mt-3 max-w-2xl text-blue-100/85">Düzenli veya misafir diyaliz randevusu için formu doldurun, ekibimiz sizi en kısa sürede arasın.</p>
    </div>
</section>
<section class="mx-auto max-w-3xl px-5 py-14 lg:px-8">
    <form id="appointment-form" class="space-y-4 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <div id="appointment-status" class="hidden rounded-lg p-3 text-sm font-medium"></div>
        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label class="block text-sm font-semibold text-slate-700">Ad Soyad *</label>
                <input type="text" name="fullName" required class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
            </div>
            <div>
                <label class="block text-sm font-semibold text-slate-700">Telefon *</label>
                <input type="tel" name="phone" required placeholder="05XX XXX XX XX" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
            </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
            <div>
                <label class="block text-sm font-semibold text-slate-700">E-posta</label>
                <input type="email" name="email" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
            </div>
            <div>
                <label class="block text-sm font-semibold text-slate-700">Tercih Edilen Tarih *</label>
                <input type="date" name="preferredDate" required min="{{ date('Y-m-d') }}" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                <p class="mt-1 text-xs text-slate-500">Randevu saatiniz, ekibimiz sizi aradığında birlikte netleştirilecektir.</p>
            </div>
        </div>
        <div>
            <label class="block text-sm font-semibold text-slate-700">Notunuz</label>
            <textarea name="message" rows="3" maxlength="1000" placeholder="Seans tercihiniz, misafir hasta bilgisi vb." class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"></textarea>
        </div>
        <button type="submit" class="w-full rounded-full bg-[color:var(--brand)] px-6 py-3 text-sm font-bold text-white transition hover:bg-[color:var(--brand-dark)]">Randevu Talebi Gönder</button>
    </form>
</section>
@endsection

@push('scripts')
<script>
document.getElementById('appointment-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const status = document.getElementById('appointment-status');
    status.className = 'rounded-lg p-3 text-sm font-medium bg-blue-50 text-blue-800';
    status.textContent = 'Talebiniz gönderiliyor...';
    status.classList.remove('hidden');
    const payload = Object.fromEntries(new FormData(form).entries());
    if (!payload.message?.trim()) delete payload.message; // API boş notu reddeder; isteğe bağlı alan boşsa gönderilmez
    try {
        const res = await fetch('/api/appointments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content },
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.message || 'Randevu talebi oluşturulamadı.');
        status.className = 'rounded-lg p-3 text-sm font-medium bg-emerald-50 text-emerald-800';
        status.textContent = 'Randevu talebiniz alındı. Ekibimiz en kısa sürede sizinle iletişime geçecektir.';
        form.reset();
    } catch (err) {
        status.className = 'rounded-lg p-3 text-sm font-medium bg-red-50 text-red-800';
        status.textContent = err.message;
    }
});
</script>
@endpush
