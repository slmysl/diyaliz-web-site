@extends('layouts.site')
@section('title', 'Merkezlerimiz | Afyon Can Diyaliz')
@section('content')
<section class="bg-[#071d35] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Merkezlerimiz</h1>
        <p class="mt-3 max-w-2xl text-blue-100/85">Afyonkarahisar ve çevresinde modern diyaliz merkezlerimizle hizmetinizdeyiz.</p>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    <div class="grid gap-6 md:grid-cols-3">
        <div class="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 class="text-xl font-extrabold text-[#0a3a82]">Afyon Can Diyaliz</h2>
            <p class="mt-3 text-sm leading-6 text-slate-600">Selçuklu Mah. Atatürk Cad. No: 54/A, Afyonkarahisar</p>
            <a href="{{ route('site.contact') }}" class="mt-5 inline-block text-sm font-bold text-[#0a3a82] hover:underline">İletişim ve Yol Tarifi →</a>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 class="text-xl font-extrabold text-[#0a3a82]">Afyon Diyaliz</h2>
            <p class="mt-3 text-sm leading-6 text-slate-600">Afyonkarahisar merkezde modern hemodiyaliz hizmetleri.</p>
            <a href="https://www.afyondiyaliz.com/" target="_blank" rel="noopener noreferrer" class="mt-5 inline-block text-sm font-bold text-[#0a3a82] hover:underline">Web Sitesini Ziyaret Et →</a>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 class="text-xl font-extrabold text-[#0a3a82]">Sandıklı Diyaliz</h2>
            <p class="mt-3 text-sm leading-6 text-slate-600">Sandıklı bölgesinde güvenli ve konforlu diyaliz merkezi.</p>
            <a href="https://sandiklidiyaliz.com/" target="_blank" rel="noopener noreferrer" class="mt-5 inline-block text-sm font-bold text-[#0a3a82] hover:underline">Web Sitesini Ziyaret Et →</a>
        </div>
    </div>
</section>
@endsection
