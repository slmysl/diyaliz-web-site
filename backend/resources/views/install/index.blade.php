<!DOCTYPE html>
<html lang="tr-TR" class="h-full antialiased">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>Diyaliz Merkezi — Kurulum</title>
    @vite(['resources/css/app.css'])
</head>
<body class="flex min-h-full items-center justify-center bg-[#071d35] p-4">
    <div class="w-full max-w-xl rounded-2xl bg-white p-8 shadow-2xl">
        <div class="text-center">
            <h1 class="text-xl font-extrabold text-slate-900">Diyaliz Merkezi — Kurulum</h1>
            <p class="mt-1 text-sm text-slate-500">Veritabanı bilgilerini ve ilk yönetici hesabını girin.</p>
        </div>

        @if($blocked)
            <div class="mt-6 rounded-lg bg-amber-50 p-4 text-sm font-medium text-amber-800">
                @if($blocked === 'locked')
                    Çok fazla hatalı deneme yapıldı. Betiği tekrar çalıştırıp yeni kod alın.
                @else
                    Kurulum kodunun süresi doldu. Betiği tekrar çalıştırıp yeni kod alın.
                @endif
            </div>
        @else
            @if(count($errors) > 0)
                <div class="mt-5 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
                    @foreach($errors as $error)
                        <p>{{ $error }}</p>
                    @endforeach
                </div>
            @endif

            <form method="POST" action="/kurulum" class="mt-6 space-y-4" autocomplete="off">
                <div>
                    <label for="code" class="block text-sm font-semibold text-slate-700">Kurulum kodu</label>
                    <input id="code" type="text" name="code" required autofocus inputmode="numeric" placeholder="0000-0000" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                    @if($remaining !== null)
                        <p class="mt-1 text-xs text-slate-500">Kalan deneme: {{ $remaining }}</p>
                    @endif
                </div>

                <h2 class="pt-2 text-sm font-extrabold uppercase tracking-wide text-slate-400">Veritabanı</h2>
                <div class="grid grid-cols-3 gap-4">
                    <div class="col-span-2">
                        <label for="dbHost" class="block text-sm font-semibold text-slate-700">Veritabanı sunucusu</label>
                        <input id="dbHost" type="text" name="dbHost" value="{{ $defaults['dbHost'] }}" required maxlength="255" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                    </div>
                    <div>
                        <label for="dbPort" class="block text-sm font-semibold text-slate-700">Port</label>
                        <input id="dbPort" type="number" name="dbPort" value="{{ $defaults['dbPort'] }}" required min="1" max="65535" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                    </div>
                </div>
                <div>
                    <label for="dbDatabase" class="block text-sm font-semibold text-slate-700">Veritabanı adı</label>
                    <input id="dbDatabase" type="text" name="dbDatabase" value="{{ $defaults['dbDatabase'] }}" required maxlength="64" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                </div>
                <div>
                    <label for="dbUsername" class="block text-sm font-semibold text-slate-700">Kullanıcı</label>
                    <input id="dbUsername" type="text" name="dbUsername" value="{{ $defaults['dbUsername'] }}" required maxlength="255" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                </div>
                <div>
                    <label for="dbPassword" class="block text-sm font-semibold text-slate-700">Parola</label>
                    <input id="dbPassword" type="password" name="dbPassword" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                    <p class="mt-1 text-xs text-slate-500">Boş bırakırsanız mevcut parola kullanılır.</p>
                </div>

                <h2 class="pt-2 text-sm font-extrabold uppercase tracking-wide text-slate-400">Site</h2>
                <div>
                    <label for="appUrl" class="block text-sm font-semibold text-slate-700">Site adresi</label>
                    <input id="appUrl" type="url" name="appUrl" value="{{ $defaults['appUrl'] }}" required class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                </div>

                <h2 class="pt-2 text-sm font-extrabold uppercase tracking-wide text-slate-400">Süper yönetici</h2>
                <div>
                    <label for="adminName" class="block text-sm font-semibold text-slate-700">Ad soyad</label>
                    <input id="adminName" type="text" name="adminName" value="{{ $defaults['adminName'] }}" required maxlength="120" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                </div>
                <div>
                    <label for="adminEmail" class="block text-sm font-semibold text-slate-700">E-posta</label>
                    <input id="adminEmail" type="email" name="adminEmail" value="{{ $defaults['adminEmail'] }}" required class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label for="adminPassword" class="block text-sm font-semibold text-slate-700">Şifre</label>
                        <input id="adminPassword" type="password" name="adminPassword" required minlength="12" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                    </div>
                    <div>
                        <label for="adminPasswordConfirmation" class="block text-sm font-semibold text-slate-700">Şifre (tekrar)</label>
                        <input id="adminPasswordConfirmation" type="password" name="adminPasswordConfirmation" required minlength="12" class="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm">
                    </div>
                </div>
                <p class="text-xs text-slate-500">Şifre en az 12 karakter olmalıdır.</p>

                <button type="submit" class="w-full rounded-lg bg-[#0a3a82] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#082d66]">Kurulumu Başlat</button>
            </form>
        @endif
    </div>
</body>
</html>
