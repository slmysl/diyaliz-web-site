<!DOCTYPE html>
<html lang="tr-TR" class="h-full antialiased">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Yönetim Paneli | Afyon Can Diyaliz</title>
    <link rel="icon" href="/favicon.ico" type="image/x-icon">
    @vite(['resources/css/app.css', 'resources/js/admin-entry.tsx'])
</head>
<body class="min-h-full bg-[#f5f7fb] text-slate-900">
    <div
        id="admin-root"
        data-page="{{ $page }}"
        data-user="{{ json_encode([
            'id' => auth()->user()?->id ?? '',
            'name' => auth()->user()?->name ?? 'Yönetici',
            'email' => auth()->user()?->email ?? '',
            'role' => is_object(auth()->user()?->role) ? auth()->user()->role->value : (auth()->user()?->role ?? 'ADMIN'),
        ]) }}"
    ></div>
</body>
</html>
