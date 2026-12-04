<!DOCTYPE html>
<html lang="tr-TR" class="h-full antialiased">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    @php($brand = \App\Support\SiteBrand::get())
    <title>Yönetici Girişi | {{ $brand['siteName'] }}</title>
    @include('partials.favicon', ['faviconUrl' => $brand['faviconUrl']])
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="flex min-h-full items-center justify-center bg-[#071d35] p-4">
    <div class="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div class="text-center">
            <img src="{{ $brand['logoUrl'] }}" alt="{{ $brand['siteName'] }}" class="mx-auto h-12 object-contain">
            <h1 class="mt-4 text-xl font-extrabold text-slate-900">Yönetim Paneli Girişi</h1>
            <p class="mt-1 text-sm text-slate-500">Devam etmek için yönetici hesabınızla giriş yapın.</p>
        </div>

        @if($errors->any())
            <div class="mt-5 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
                {{ $errors->first() }}
            </div>
        @endif

        <form method="POST" action="{{ route('admin.login.post') }}" class="mt-6 space-y-4">
            @csrf
            <div>
                <label class="block text-sm font-semibold text-slate-700">E-posta</label>
                <input type="email" name="email" value="{{ old('email') }}" required autofocus class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
            </div>
            <div>
                <label class="block text-sm font-semibold text-slate-700">Şifre</label>
                <input type="password" name="password" required class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
            </div>
            <button type="submit" class="w-full rounded-lg bg-[#0a3a82] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#082d66]">Giriş Yap</button>
        </form>
        <div class="mt-5 text-center">
            <a href="/" class="text-xs font-semibold text-slate-500 hover:text-[#0a3a82]">← Web Sitesine Dön</a>
        </div>
    </div>
</body>
</html>
