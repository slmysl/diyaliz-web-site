@extends('layouts.site')
@section('title', 'İletişim | Afyon Can Diyaliz')
@section('content')
@php
    $phone = trim($siteSettings['phone'] ?? '') ?: '0 272 213 30 09';
    $email = trim($siteSettings['email'] ?? '') ?: 'afyoncan@gmail.com';
    $address = trim($siteSettings['address'] ?? '') ?: 'Selçuklu Mah. Atatürk Cad. No: 54/A, Afyonkarahisar';
@endphp
<section class="bg-[#071d35] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">İletişim</h1>
        <p class="mt-3 max-w-2xl text-blue-100/85">Sorularınız ve bilgi talepleriniz için bize ulaşabilirsiniz.</p>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    <div class="grid gap-10 lg:grid-cols-2">
        <div class="space-y-6">
            <h2 class="text-2xl font-bold text-[#0a3a82]">İletişim Bilgilerimiz</h2>
            <div class="space-y-3 text-sm text-slate-700">
                <p><strong>Telefon:</strong> <a href="tel:{{ preg_replace('/[^\d+]/', '', $phone) }}" class="text-[#0a3a82] hover:underline">{{ $phone }}</a></p>
                <p><strong>E-posta:</strong> <a href="mailto:{{ $email }}" class="text-[#0a3a82] hover:underline">{{ $email }}</a></p>
                <p><strong>Adres:</strong> {{ $address }}</p>
            </div>
        </div>
        <form id="contact-form" class="space-y-4 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 class="text-xl font-bold text-slate-900">Mesaj Gönderin</h2>
            <div id="contact-status" class="hidden rounded-lg p-3 text-sm font-medium"></div>
            <div>
                <label class="block text-sm font-semibold text-slate-700">Ad Soyad *</label>
                <input type="text" name="name" required class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
                <div>
                    <label class="block text-sm font-semibold text-slate-700">E-posta *</label>
                    <input type="email" name="email" required class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                </div>
                <div>
                    <label class="block text-sm font-semibold text-slate-700">Telefon</label>
                    <input type="tel" name="phone" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                </div>
            </div>
            <div>
                <label class="block text-sm font-semibold text-slate-700">Konu</label>
                <input type="text" name="subject" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
            </div>
            <div>
                <label class="block text-sm font-semibold text-slate-700">Mesajınız *</label>
                <textarea name="message" rows="4" required class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"></textarea>
            </div>
            <button type="submit" class="w-full rounded-full bg-[#0a3a82] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#082d66]">Gönder</button>
        </form>
    </div>
</section>
@endsection

@push('scripts')
<script>
document.getElementById('contact-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const status = document.getElementById('contact-status');
    status.className = 'rounded-lg p-3 text-sm font-medium bg-blue-50 text-blue-800';
    status.textContent = 'Gönderiliyor...';
    status.classList.remove('hidden');
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
        const res = await fetch('/api/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content },
            body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || data.message || 'Mesaj gönderilemedi.');
        status.className = 'rounded-lg p-3 text-sm font-medium bg-emerald-50 text-emerald-800';
        status.textContent = data.message || 'Mesajınız başarıyla iletildi.';
        form.reset();
    } catch (err) {
        status.className = 'rounded-lg p-3 text-sm font-medium bg-red-50 text-red-800';
        status.textContent = err.message;
    }
});
</script>
@endpush
