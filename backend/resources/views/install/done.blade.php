<!DOCTYPE html>
<html lang="tr-TR" class="h-full antialiased">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>Diyaliz Merkezi — Kurulum Tamamlandı</title>
    @vite(['resources/css/app.css'])
</head>
<body class="flex min-h-full items-center justify-center bg-[#071d35] p-4">
    <div class="w-full max-w-xl rounded-2xl bg-white p-8 shadow-2xl">
        <h1 class="text-xl font-extrabold text-slate-900">Kurulum tamamlandı</h1>
        @if(!empty($adminExisted))
            <p class="mt-3 rounded-lg bg-amber-50 p-3 text-sm font-medium text-amber-800">Süper yönetici zaten mevcut olduğu için yeni bir hesap oluşturulmadı.</p>
        @endif
        <ul class="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-600">
            <li>Site Ayarları'ndan site adı, logo ve iletişim bilgilerini doldurun.</li>
            <li>Sunucuda betiği bir kez daha çalıştırın (<code>.env</code> izinleri daraltılır).</li>
        </ul>
        <a href="/admin/giris" class="mt-6 block w-full rounded-lg bg-[#0a3a82] px-4 py-2.5 text-center text-sm font-bold text-white transition hover:bg-[#082d66]">Yönetici Girişine Git</a>
    </div>
</body>
</html>
