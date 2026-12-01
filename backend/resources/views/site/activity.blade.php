@extends('layouts.site')
@section('title', 'Kurumsal Faaliyet Şeması | Afyon Can Diyaliz')
@section('content')
<section class="bg-[#071d35] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Kurumsal Faaliyet Şeması</h1>
    </div>
</section>
<section class="mx-auto max-w-5xl px-5 py-14 lg:px-8">
    <div class="grid gap-5 sm:grid-cols-2">
        @foreach([
            ['Klinik Hizmetler', 'Hemodiyaliz seans yönetimi, nefroloji ve uzman hekim takibi, acil müdahale hazırlığı.'],
            ['Hemşirelik Hizmetleri', 'Damar yolu bakımı, seans içi vital takip, hasta eğitimi ve enfeksiyon kontrolü.'],
            ['Teknik ve Su Sistemi', 'Reverse Osmosis su arıtma sistemi bakımı, cihaz kalibrasyonu ve periyodik kontroller.'],
            ['Hasta Hizmetleri & Ulaşım', 'Randevu planlama, SGK işlemleri, ücretsiz hasta transfer servisi ve danışma.'],
        ] as [$title, $desc])
            <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 class="text-lg font-bold text-[#0a3a82]">{{ $title }}</h2>
                <p class="mt-2 text-sm leading-6 text-slate-600">{{ $desc }}</p>
            </div>
        @endforeach
    </div>
</section>
@endsection
