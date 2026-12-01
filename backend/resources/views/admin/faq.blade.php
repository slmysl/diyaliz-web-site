@extends('layouts.admin')
@section('page_title', 'Sıkça Sorulan Sorular')
@section('content')
<div class="grid gap-6 lg:grid-cols-3">
    <form id="faq-form" class="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
        <h2 class="text-base font-bold text-slate-900">Yeni Soru Ekle</h2>
        <input type="text" name="question" placeholder="Soru *" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
        <textarea name="answer" rows="4" placeholder="Cevap *" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"></textarea>
        <button type="submit" class="w-full rounded-lg bg-[#0a3a82] py-2 text-sm font-bold text-white">Kaydet</button>
    </form>

    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
        <h2 class="mb-4 text-base font-bold text-slate-900">Sorular</h2>
        <div id="faq-list" class="space-y-3 text-sm text-slate-600">Yükleniyor...</div>
    </div>
</div>
@endsection

@push('scripts')
<script>
async function loadFaqs() {
    const el = document.getElementById('faq-list');
    try {
        const res = await adminFetch('/api/admin/faq');
        const items = res.data || res.faqs || [];
        el.innerHTML = items.length ? items.map(f => `
            <div class="flex items-start justify-between gap-4 rounded-lg border border-slate-200 p-3">
                <div>
                    <div class="font-bold text-slate-900">${f.question}</div>
                    <div class="mt-1 text-xs text-slate-600">${f.answer}</div>
                </div>
                <button onclick="deleteFaq('${f.id}')" class="shrink-0 rounded bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">Sil</button>
            </div>
        `).join('') : '<p>Henüz soru yok.</p>';
    } catch (e) { el.innerHTML = `<p class="text-red-600">${e.message}</p>`; }
}

document.getElementById('faq-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const payload = Object.fromEntries(new FormData(form).entries());
    payload.isPublished = true;
    try {
        await adminFetch('/api/admin/faq', { method: 'POST', body: JSON.stringify(payload) });
        form.reset();
        loadFaqs();
    } catch (err) { alert(err.message); }
});

async function deleteFaq(id) {
    if (!confirm('Soruyu silmek istiyor musunuz?')) return;
    try { await adminFetch('/api/admin/faq/' + id, { method: 'DELETE' }); loadFaqs(); } catch (e) { alert(e.message); }
}
loadFaqs();
</script>
@endpush
