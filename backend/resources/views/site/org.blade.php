@extends('layouts.site')
@section('title', 'Organizasyon Şeması | Afyon Can Diyaliz')
@section('content')
<section class="bg-[#071d35] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Organizasyon Şeması</h1>
    </div>
</section>
<section class="mx-auto max-w-5xl px-5 py-14 lg:px-8">
    <div class="flex flex-col items-center gap-6">
        <div class="w-full max-w-md rounded-2xl bg-[#0a3a82] p-5 text-center text-white shadow">
            <div class="text-xs font-semibold uppercase tracking-wider text-cyan-200">Üst Yönetim</div>
            <div class="mt-1 text-lg font-bold">Yönetim Kurulu & Mesul Müdür</div>
        </div>
        <div class="grid w-full gap-4 sm:grid-cols-3">
            <div class="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <div class="font-bold text-[#0a3a82]">Tıbbi Hizmetler</div>
                <p class="mt-1 text-xs text-slate-600">Nefroloji Uzmanı & Diyaliz Hekimleri</p>
            </div>
            <div class="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <div class="font-bold text-[#0a3a82]">Hemşirelik & Bakım</div>
                <p class="mt-1 text-xs text-slate-600">Sorumlu Hemşire & Diyaliz Hemşireleri</p>
            </div>
            <div class="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                <div class="font-bold text-[#0a3a82]">İdari & Teknik Birim</div>
                <p class="mt-1 text-xs text-slate-600">Hasta Kabul, Teknik Servis & Ulaşım</p>
            </div>
        </div>
    </div>
</section>
@endsection
