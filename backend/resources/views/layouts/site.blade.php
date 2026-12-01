<!DOCTYPE html>
<html lang="tr-TR" class="h-full antialiased">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', ($siteSettings['siteName'] ?? 'Afyon Can Diyaliz') . ' | Güvenli ve Konforlu Diyaliz')</title>
    <meta name="description" content="@yield('description', 'Afyon Can Diyaliz\'de hasta odaklı, güvenli ve konforlu diyaliz hizmetleri.')">
    <link rel="canonical" href="{{ url()->current() }}">
    <link rel="icon" href="/favicon.ico" type="image/x-icon">
    <link rel="apple-touch-icon" href="/apple-icon.png">
    <meta property="og:title" content="@yield('title', $siteSettings['siteName'] ?? 'Afyon Can Diyaliz')">
    <meta property="og:description" content="@yield('description', 'Afyon Can Diyaliz\'de hasta odaklı, güvenli ve konforlu diyaliz hizmetleri.')">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="tr_TR">
    <meta property="og:url" content="{{ url()->current() }}">
    <meta property="og:image" content="{{ url('/images/hero.jpg') }}">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @stack('head')
</head>
<body class="min-h-full flex flex-col bg-white text-slate-900">
@php
    $siteName = trim($siteSettings['siteName'] ?? '') ?: 'Afyon Can Diyaliz';
    $phone = trim($siteSettings['phone'] ?? '') ?: '0 272 213 30 09';
    $phoneHref = preg_replace('/[^\d+]/', '', $phone);
    $email = trim($siteSettings['email'] ?? '') ?: 'afyoncan@gmail.com';
    $address = trim($siteSettings['address'] ?? '') ?: 'Selçuklu Mah. Atatürk Cad. No: 54/A, Afyonkarahisar';
    $mapUrl = 'https://www.google.com/maps/dir/?api=1&destination=' . urlencode($address);
@endphp

<header class="sticky top-0 z-50 bg-white shadow-sm">
    <div class="hidden bg-[#0a3a82] text-white md:block">
        <div class="mx-auto flex max-w-[1440px] items-center gap-6 px-5 py-1.5 text-xs lg:px-8">
            @if($phone && $phoneHref)
                <a href="tel:{{ $phoneHref }}" class="inline-flex items-center gap-2 text-white/90 transition hover:text-white">
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    {{ $phone }}
                </a>
            @endif
            @if($email)
                <a href="mailto:{{ $email }}" class="inline-flex items-center gap-2 text-white/90 transition hover:text-white">
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                    {{ $email }}
                </a>
            @endif
            <span class="ml-auto inline-flex items-center gap-2 text-white/85">
                <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                Afyonkarahisar
            </span>
        </div>
    </div>

    <div class="mx-auto flex min-h-[68px] max-w-[1440px] items-center justify-between gap-3 px-4 py-2 md:min-h-[100px] sm:px-5 lg:px-8">
        <a href="{{ route('site.home') }}" aria-label="{{ $siteName }} ana sayfa" class="flex min-w-0 shrink-0 items-center">
            <img src="/images/afyoncan-logo.png" alt="{{ $siteName }}" width="350" height="60" class="h-auto w-[170px] object-contain sm:w-[200px] xl:w-[220px]">
        </a>

        <nav aria-label="Ana menü" class="hidden items-center gap-1 lg:flex xl:gap-2">
            <a href="{{ route('site.home') }}" class="rounded-lg px-3 py-2 text-xs font-bold tracking-wide transition {{ request()->routeIs('site.home') ? 'text-[#0a3a82] bg-blue-50' : 'text-slate-700 hover:text-[#0a3a82] hover:bg-slate-50' }}">ANASAYFA</a>

            <div class="relative group">
                <a href="{{ route('site.about') }}" class="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold tracking-wide transition {{ request()->routeIs('site.about','site.mission','site.goals','site.activity','site.org') ? 'text-[#0a3a82] bg-blue-50' : 'text-slate-700 hover:text-[#0a3a82] hover:bg-slate-50' }}">
                    KURUMSAL
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6"/></svg>
                </a>
                <div class="invisible absolute left-0 top-full z-50 min-w-[230px] pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100">
                    <div class="rounded-xl border border-slate-100 bg-white p-2 shadow-xl">
                        <a href="{{ route('site.about') }}" class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0a3a82]">Hakkımızda</a>
                        <a href="{{ route('site.mission') }}" class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0a3a82]">Misyon ve Vizyon</a>
                        <a href="{{ route('site.goals') }}" class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0a3a82]">Amaç ve Hedefler</a>
                        <a href="{{ route('site.activity') }}" class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0a3a82]">Kurumsal Faaliyet Şeması</a>
                        <a href="{{ route('site.org') }}" class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0a3a82]">Organizasyon Şeması</a>
                    </div>
                </div>
            </div>

            <a href="{{ route('site.doctors') }}" class="rounded-lg px-3 py-2 text-xs font-bold tracking-wide transition {{ request()->routeIs('site.doctors') ? 'text-[#0a3a82] bg-blue-50' : 'text-slate-700 hover:text-[#0a3a82] hover:bg-slate-50' }}">DOKTORLARIMIZ</a>

            <div class="relative group">
                <a href="{{ route('site.centers') }}" class="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold tracking-wide transition {{ request()->routeIs('site.centers') ? 'text-[#0a3a82] bg-blue-50' : 'text-slate-700 hover:text-[#0a3a82] hover:bg-slate-50' }}">
                    MERKEZLERİMİZ
                    <svg class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="m6 9 6 6 6-6"/></svg>
                </a>
                <div class="invisible absolute left-0 top-full z-50 min-w-[200px] pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100">
                    <div class="rounded-xl border border-slate-100 bg-white p-2 shadow-xl">
                        <a href="https://www.afyondiyaliz.com/" target="_blank" rel="noopener noreferrer" class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0a3a82]">Afyon Diyaliz</a>
                        <a href="https://sandiklidiyaliz.com/" target="_blank" rel="noopener noreferrer" class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-[#0a3a82]">Sandıklı Diyaliz</a>
                    </div>
                </div>
            </div>

            <a href="{{ route('site.gallery') }}" class="rounded-lg px-3 py-2 text-xs font-bold tracking-wide transition {{ request()->routeIs('site.gallery') ? 'text-[#0a3a82] bg-blue-50' : 'text-slate-700 hover:text-[#0a3a82] hover:bg-slate-50' }}">GALERİ</a>
            <a href="{{ route('site.blog') }}" class="rounded-lg px-3 py-2 text-xs font-bold tracking-wide transition {{ request()->routeIs('site.blog*') ? 'text-[#0a3a82] bg-blue-50' : 'text-slate-700 hover:text-[#0a3a82] hover:bg-slate-50' }}">BLOG</a>
            <a href="{{ route('site.contact') }}" class="rounded-lg px-3 py-2 text-xs font-bold tracking-wide transition {{ request()->routeIs('site.contact') ? 'text-[#0a3a82] bg-blue-50' : 'text-slate-700 hover:text-[#0a3a82] hover:bg-slate-50' }}">İLETİŞİM</a>
            <a href="{{ route('site.appointment') }}" class="ml-2 rounded-full bg-[#0a3a82] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#082d66]">Randevu Al</a>
        </nav>

        <button type="button" id="mobile-menu-btn" aria-label="Menüyü aç" class="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden">
            <svg class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
    </div>

    <div id="mobile-menu" class="hidden border-t border-slate-100 bg-white px-4 py-4 shadow-lg lg:hidden">
        <div class="flex flex-col gap-1 text-sm font-semibold text-slate-700">
            <a href="{{ route('site.home') }}" class="rounded-lg px-3 py-2 hover:bg-blue-50">Anasayfa</a>
            <a href="{{ route('site.about') }}" class="rounded-lg px-3 py-2 hover:bg-blue-50">Hakkımızda</a>
            <a href="{{ route('site.mission') }}" class="rounded-lg px-3 py-2 pl-6 text-slate-600 hover:bg-blue-50">Misyon ve Vizyon</a>
            <a href="{{ route('site.goals') }}" class="rounded-lg px-3 py-2 pl-6 text-slate-600 hover:bg-blue-50">Amaç ve Hedefler</a>
            <a href="{{ route('site.activity') }}" class="rounded-lg px-3 py-2 pl-6 text-slate-600 hover:bg-blue-50">Kurumsal Faaliyet Şeması</a>
            <a href="{{ route('site.org') }}" class="rounded-lg px-3 py-2 pl-6 text-slate-600 hover:bg-blue-50">Organizasyon Şeması</a>
            <a href="{{ route('site.doctors') }}" class="rounded-lg px-3 py-2 hover:bg-blue-50">Doktorlarımız</a>
            <a href="{{ route('site.centers') }}" class="rounded-lg px-3 py-2 hover:bg-blue-50">Merkezlerimiz</a>
            <a href="{{ route('site.gallery') }}" class="rounded-lg px-3 py-2 hover:bg-blue-50">Galeri</a>
            <a href="{{ route('site.blog') }}" class="rounded-lg px-3 py-2 hover:bg-blue-50">Blog</a>
            <a href="{{ route('site.faq') }}" class="rounded-lg px-3 py-2 hover:bg-blue-50">Sıkça Sorulan Sorular</a>
            <a href="{{ route('site.contact') }}" class="rounded-lg px-3 py-2 hover:bg-blue-50">İletişim</a>
            <a href="{{ route('site.appointment') }}" class="mt-2 rounded-full bg-[#0a3a82] px-4 py-2.5 text-center font-bold text-white">Randevu Al</a>
        </div>
    </div>
</header>

<main class="flex-1">
    @yield('content')
</main>

<footer class="bg-[#071d35] px-5 py-9 text-white lg:px-8">
    <div class="mx-auto grid max-w-7xl gap-9 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-12">
        <div>
            <a href="{{ route('site.home') }}" class="text-lg font-extrabold tracking-tight">{{ $siteName }}</a>
            <p class="mt-2 max-w-md text-sm leading-6 text-blue-100/75">
                Diyaliz yolculuğunuz boyunca güvenli ve özenli bakım için yanınızdayız.
            </p>
            <address class="mt-5 flex flex-col gap-2 not-italic text-sm text-blue-50/90">
                <a class="w-fit hover:text-cyan-200" href="tel:{{ $phoneHref }}">{{ $phone }}</a>
                <a class="w-fit hover:text-cyan-200" href="mailto:{{ $email }}">{{ $email }}</a>
                <a class="max-w-sm leading-6 hover:text-cyan-200" href="{{ $mapUrl }}" target="_blank" rel="noopener noreferrer">
                    {{ $address }} · Yol tarifi
                </a>
            </address>
        </div>
        <nav aria-label="Alt menü" class="grid content-start gap-x-8 gap-y-3 text-sm font-semibold text-blue-50/85 sm:grid-cols-2">
            <a href="{{ route('site.about') }}" class="transition hover:text-cyan-200">Hakkımızda</a>
            <a href="{{ route('site.doctors') }}" class="transition hover:text-cyan-200">Doktorlarımız</a>
            <a href="{{ route('site.centers') }}" class="transition hover:text-cyan-200">Merkezlerimiz</a>
            <a href="{{ route('site.gallery') }}" class="transition hover:text-cyan-200">Galeri</a>
            <a href="{{ route('site.blog') }}" class="transition hover:text-cyan-200">Blog</a>
            <a href="{{ route('site.faq') }}" class="transition hover:text-cyan-200">Sıkça Sorulan Sorular</a>
            <a href="{{ route('site.contact') }}" class="transition hover:text-cyan-200">İletişim</a>
        </nav>
    </div>
    <div class="mx-auto mt-8 flex max-w-7xl flex-col gap-2 border-t border-white/15 pt-5 text-xs text-blue-100/60 sm:flex-row sm:items-center sm:justify-between">
        <p>© {{ date('Y') }} {{ $siteName }}. Tüm hakları saklıdır.</p>
        <p class="text-left text-[11px] text-blue-100/50 sm:text-right">Developer by Uysal Yazılım</p>
    </div>
</footer>

<script>
document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
    document.getElementById('mobile-menu')?.classList.toggle('hidden');
});
</script>
@stack('scripts')
</body>
</html>
