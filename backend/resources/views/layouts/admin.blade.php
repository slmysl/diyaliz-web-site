<!DOCTYPE html>
<html lang="tr-TR" class="h-full antialiased">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    @php($brand = \App\Support\SiteBrand::get())
    <title>@yield('title', 'Yönetim Paneli | '.$brand['siteName'])</title>
    @include('partials.favicon', ['faviconUrl' => $brand['faviconUrl']])
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @stack('head')
</head>
<body class="min-h-full bg-slate-50 text-slate-900">
@php
    $admin = auth()->user();
    $navItems = [
        ['route' => 'admin.dashboard', 'label' => 'Genel Bakış', 'href' => '/admin'],
        ['route' => 'admin.appointments', 'label' => 'Randevular', 'href' => '/admin/randevular'],
        ['route' => 'admin.doctors', 'label' => 'Doktorlar', 'href' => '/admin/doktorlar'],
        ['route' => 'admin.blog', 'label' => 'Blog Yazıları', 'href' => '/admin/blog'],
        ['route' => 'admin.gallery', 'label' => 'Galeri', 'href' => '/admin/galeri'],
        ['route' => 'admin.faq', 'label' => 'SSS', 'href' => '/admin/sss'],
        ['route' => 'admin.pages', 'label' => 'Sayfalar', 'href' => '/admin/sayfalar'],
        ['route' => 'admin.centers', 'label' => 'Merkezler', 'href' => '/admin/merkezler'],
        ['route' => 'admin.settings', 'label' => 'Site Ayarları', 'href' => '/admin/site-ayarlari'],
        ['route' => 'admin.users', 'label' => 'Yöneticiler', 'href' => '/admin/yoneticiler'],
        ['route' => 'admin.profile', 'label' => 'Profilim', 'href' => '/admin/profilim'],
    ];
@endphp

<div class="flex min-h-screen">
    <aside class="hidden w-64 shrink-0 flex-col bg-[#071d35] text-white lg:flex">
        <div class="flex h-16 items-center gap-3 border-b border-white/10 px-5">
            <a href="/admin" class="text-base font-extrabold tracking-tight text-white">{{ $brand['siteName'] }}</a>
        </div>
        <nav class="flex-1 space-y-1 p-3 text-sm font-medium">
            @foreach($navItems as $item)
                <a href="{{ $item['href'] }}"
                   class="flex items-center rounded-lg px-3 py-2.5 transition {{ request()->routeIs($item['route']) ? 'bg-blue-600 text-white shadow-sm' : 'text-blue-100/80 hover:bg-white/10 hover:text-white' }}">
                    {{ $item['label'] }}
                </a>
            @endforeach
        </nav>
        <div class="border-t border-white/10 p-4 text-xs text-blue-100/70">
            <div class="font-semibold text-white">{{ $admin?->name ?? 'Yönetici' }}</div>
            <div class="truncate">{{ $admin?->email ?? '' }}</div>
            <div class="mt-3 flex items-center gap-2">
                <a href="/" target="_blank" class="rounded-md bg-white/10 px-2.5 py-1.5 text-white hover:bg-white/20">Siteyi Gör</a>
                <form method="POST" action="{{ route('admin.logout') }}" class="inline">
                    @csrf
                    <button type="submit" class="rounded-md bg-red-600/80 px-2.5 py-1.5 text-white hover:bg-red-600">Çıkış</button>
                </form>
            </div>
        </div>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
        <header class="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
            <div class="flex items-center gap-3">
                <button type="button" id="admin-mobile-toggle" class="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden">☰</button>
                <h1 class="text-lg font-bold text-slate-900">@yield('page_title', 'Yönetim Paneli')</h1>
            </div>
            <div class="flex items-center gap-3 text-sm">
                <span class="hidden text-slate-600 sm:inline">{{ $admin?->name }}</span>
                <form method="POST" action="{{ route('admin.logout') }}">
                    @csrf
                    <button type="submit" class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">Çıkış Yap</button>
                </form>
            </div>
        </header>

        <div id="admin-mobile-nav" class="hidden border-b border-slate-200 bg-[#071d35] p-3 text-sm text-white lg:hidden">
            <div class="grid grid-cols-2 gap-1">
                @foreach($navItems as $item)
                    <a href="{{ $item['href'] }}" class="rounded-lg px-3 py-2 {{ request()->routeIs($item['route']) ? 'bg-blue-600' : 'hover:bg-white/10' }}">{{ $item['label'] }}</a>
                @endforeach
            </div>
        </div>

        <main class="flex-1 p-4 lg:p-8">
            @yield('content')
        </main>
    </div>
</div>

<script>
document.getElementById('admin-mobile-toggle')?.addEventListener('click', () => {
    document.getElementById('admin-mobile-nav')?.classList.toggle('hidden');
});

window.adminFetch = async function (url, options = {}) {
    const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    const isFormData = options.body instanceof FormData;
    const headers = Object.assign(
        { 'Accept': 'application/json', 'X-CSRF-TOKEN': csrf, 'X-Requested-With': 'XMLHttpRequest' },
        isFormData ? {} : { 'Content-Type': 'application/json' },
        options.headers || {}
    );
    const res = await fetch(url, Object.assign({ credentials: 'same-origin' }, options, { headers }));
    const text = await res.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = { message: text }; }
    if (!res.ok) {
        const msg = data.error || data.message || 'İşlem başarısız oldu.';
        throw new Error(msg);
    }
    return data;
};
</script>
@stack('scripts')
</body>
</html>
