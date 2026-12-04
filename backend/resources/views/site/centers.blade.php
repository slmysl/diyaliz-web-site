@extends('layouts.site')
@section('title', 'Merkezlerimiz | ' . ($siteSettings['siteName'] ?? 'Diyaliz Merkezi'))
@section('content')
@php
    // Denetleyicinin verdiği ayarlar (varsayılanlarla birleşik + iletişim alanları).
    $cfg = $siteSettings ?? [];
    $centers = $centers ?? collect();
@endphp
<section class="bg-[color:var(--brand-dark)] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Merkezlerimiz</h1>
        <p class="mt-3 max-w-2xl text-blue-100/85">{{ $cfg['centersIntro'] ?? '' }}</p>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    <div class="grid gap-6 md:grid-cols-3">
        @forelse($centers as $center)
        <div class="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 class="text-xl font-extrabold text-[color:var(--brand)]">{{ $center->name }}</h2>
            @if($center->description)
                <p class="mt-3 text-sm leading-6 text-slate-600">{{ $center->description }}</p>
            @endif
            @if($center->linkUrl)
                <a href="{{ $center->linkUrl }}" target="_blank" rel="noopener noreferrer" class="mt-5 inline-block text-sm font-bold text-[color:var(--brand)] hover:underline">Web Sitesini Ziyaret Et →</a>
            @else
                <a href="{{ route('site.contact') }}" class="mt-5 inline-block text-sm font-bold text-[color:var(--brand)] hover:underline">İletişim ve Yol Tarifi →</a>
            @endif
        </div>
        @empty
        <div class="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 class="text-xl font-extrabold text-[color:var(--brand)]">{{ $cfg['siteName'] ?? '' }}</h2>
            @if(!empty($cfg['address']))
                <p class="mt-3 text-sm leading-6 text-slate-600">{{ $cfg['address'] }}</p>
            @endif
            <a href="{{ route('site.contact') }}" class="mt-5 inline-block text-sm font-bold text-[color:var(--brand)] hover:underline">İletişim ve Yol Tarifi →</a>
        </div>
        @endforelse
    </div>
</section>
@endsection
