@extends('layouts.site')

@section('title', ($siteSettings['siteName'] ?? 'Afyon Can Diyaliz') . ' | Güvenli ve Konforlu Diyaliz')
@section('description', "Afyon Can Diyaliz'de hasta odaklı, güvenli ve konforlu hemodiyaliz hizmetleri.")

@section('content')
<section class="relative overflow-hidden bg-[#071d35] text-white">
    <img src="/images/hero.jpg" alt="Afyon Can Diyaliz Merkezi" class="absolute inset-0 h-full w-full object-cover opacity-35">
    <div class="relative mx-auto max-w-7xl px-5 py-20 sm:py-28 lg:px-8">
        <div class="max-w-2xl">
            <span class="inline-block rounded-full bg-cyan-400/20 px-4 py-1.5 text-xs font-bold tracking-wider text-cyan-200 uppercase">Afyonkarahisar Özel Diyaliz Merkezi</span>
            <h1 class="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl leading-tight">
                Güvenli, Modern ve Konforlu Diyaliz Hizmeti
            </h1>
            <p class="mt-5 text-base leading-7 text-blue-100/90 sm:text-lg">
                Uzman hekim kadromuz, deneyimli hemşirelerimiz ve son teknoloji hemodiyaliz cihazlarımızla sağlığınız ve konforunuz için yanınızdayız.
            </p>
            <div class="mt-8 flex flex-wrap gap-3">
                <a href="{{ route('site.appointment') }}" class="rounded-full bg-cyan-500 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-cyan-400">Online Randevu Al</a>
                <a href="{{ route('site.contact') }}" class="rounded-full border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20">Bize Ulaşın</a>
            </div>
        </div>
    </div>
</section>

<section class="mx-auto max-w-7xl px-5 py-16 lg:px-8">
    <div class="grid gap-6 md:grid-cols-3">
        <div class="rounded-2xl border border-slate-100 bg-slate-50 p-7">
            <h2 class="text-lg font-bold text-[#0a3a82]">Uzman Sağlık Ekibi</h2>
            <p class="mt-2 text-sm leading-6 text-slate-600">Nefroloji ve hemodiyaliz alanında deneyimli hekimler ve sertifikalı diyaliz hemşireleri ile kesintisiz takip.</p>
        </div>
        <div class="rounded-2xl border border-slate-100 bg-slate-50 p-7">
            <h2 class="text-lg font-bold text-[#0a3a82]">Modern Teknoloji & Hijyen</h2>
            <p class="mt-2 text-sm leading-6 text-slate-600">Uluslararası standartlarda su arıtma sistemi, yüksek biyouyumlu cihazlar ve titiz enfeksiyon kontrolü.</p>
        </div>
        <div class="rounded-2xl border border-slate-100 bg-slate-50 p-7">
            <h2 class="text-lg font-bold text-[#0a3a82]">Ücretsiz Hasta Servisi</h2>
            <p class="mt-2 text-sm leading-6 text-slate-600">Evinizden merkezimize ve seans sonrası evinize konforlu, klimalı servis araçlarımızla güvenli ulaşım.</p>
        </div>
    </div>
</section>

@if($doctors->isNotEmpty())
<section class="bg-slate-50 py-16">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <div class="flex items-end justify-between gap-4">
            <div>
                <h2 class="text-2xl font-extrabold text-slate-900 sm:text-3xl">Doktorlarımız</h2>
                <p class="mt-2 text-sm text-slate-600">Alanında uzman hekim kadromuzla tanışın.</p>
            </div>
            <a href="{{ route('site.doctors') }}" class="text-sm font-bold text-[#0a3a82] hover:underline">Tümünü Gör →</a>
        </div>
        <div class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            @foreach($doctors as $doc)
                <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div class="aspect-[4/3] bg-slate-100">
                        @if($doc->photoUrl)
                            <img src="{{ $doc->photoUrl }}" alt="{{ $doc->name }}" class="h-full w-full object-cover">
                        @else
                            <div class="flex h-full items-center justify-center text-3xl font-bold text-slate-300">{{ mb_substr($doc->name, 0, 1) }}</div>
                        @endif
                    </div>
                    <div class="p-5">
                        <div class="text-xs font-bold text-[#0a3a82]">{{ $doc->title }}</div>
                        <h3 class="mt-1 text-base font-bold text-slate-900">{{ $doc->name }}</h3>
                        @if($doc->specialty)
                            <p class="mt-1 text-xs text-slate-500">{{ $doc->specialty }}</p>
                        @endif
                    </div>
                </div>
            @endforeach
        </div>
    </div>
</section>
@endif

@if($posts->isNotEmpty())
<section class="mx-auto max-w-7xl px-5 py-16 lg:px-8">
    <div class="flex items-end justify-between gap-4">
        <div>
            <h2 class="text-2xl font-extrabold text-slate-900 sm:text-3xl">Sağlık Rehberi & Blog</h2>
            <p class="mt-2 text-sm text-slate-600">Diyaliz, beslenme ve böbrek sağlığı hakkında güncel yazılar.</p>
        </div>
        <a href="{{ route('site.blog') }}" class="text-sm font-bold text-[#0a3a82] hover:underline">Tüm Yazılar →</a>
    </div>
    <div class="mt-8 grid gap-6 md:grid-cols-3">
        @foreach($posts as $post)
            <a href="{{ route('site.blog.show', $post->slug) }}" class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
                @if($post->coverImageUrl)
                    <div class="aspect-[16/10] overflow-hidden bg-slate-100">
                        <img src="{{ $post->coverImageUrl }}" alt="{{ $post->title }}" class="h-full w-full object-cover transition duration-300 group-hover:scale-105">
                    </div>
                @endif
                <div class="p-5">
                    <h3 class="text-base font-bold text-slate-900 group-hover:text-[#0a3a82]">{{ $post->title }}</h3>
                    @if($post->excerpt)
                        <p class="mt-2 line-clamp-3 text-sm text-slate-600">{{ $post->excerpt }}</p>
                    @endif
                </div>
            </a>
        @endforeach
    </div>
</section>
@endif

<section class="bg-[#0a3a82] py-14 text-white">
    <div class="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center lg:px-8">
        <div>
            <h2 class="text-2xl font-extrabold">Misafir veya Düzenli Diyaliz Randevusu</h2>
            <p class="mt-2 text-sm text-blue-100">Afyonkarahisar ziyaretinizde veya düzenli tedavi programınız için hemen randevu talebi oluşturun.</p>
        </div>
        <a href="{{ route('site.appointment') }}" class="shrink-0 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-[#0a3a82] shadow transition hover:bg-blue-50">Randevu Talebi Oluştur</a>
    </div>
</section>
@endsection
