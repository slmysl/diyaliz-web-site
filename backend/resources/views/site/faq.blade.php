@extends('layouts.site')
@section('title', 'Sıkça Sorulan Sorular | ' . ($siteSettings['siteName'] ?? 'Diyaliz Merkezi'))
@section('content')
<section class="bg-[color:var(--brand-dark)] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Sıkça Sorulan Sorular</h1>
        <p class="mt-3 max-w-2xl text-blue-100/85">Diyaliz tedavisi ve merkezimiz hakkında merak edilenler.</p>
    </div>
</section>
<section class="mx-auto max-w-4xl px-5 py-14 lg:px-8">
    @if($faqs->isEmpty())
        <p class="text-center text-slate-500">Henüz soru eklenmemiştir.</p>
    @else
        <div class="space-y-3">
            @foreach($faqs as $faq)
                <details class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <summary class="flex cursor-pointer list-none items-center justify-between font-bold text-slate-900">
                        <span>{{ $faq->question }}</span>
                        <span class="ml-4 text-[color:var(--brand)] transition group-open:rotate-45">+</span>
                    </summary>
                    <p class="mt-3 text-sm leading-6 text-slate-600">{{ $faq->answer }}</p>
                </details>
            @endforeach
        </div>
    @endif
</section>
@endsection
