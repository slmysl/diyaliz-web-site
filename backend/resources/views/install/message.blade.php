<!DOCTYPE html>
<html lang="tr-TR" class="h-full antialiased">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>Diyaliz Merkezi — {{ $title }}</title>
    @vite(['resources/css/app.css'])
</head>
<body class="flex min-h-full items-center justify-center bg-[#071d35] p-4">
    <div class="w-full max-w-xl rounded-2xl bg-white p-8 shadow-2xl">
        <h1 class="text-xl font-extrabold text-slate-900">{{ $title }}</h1>
        <div class="mt-4 space-y-3 rounded-lg bg-red-50 p-4 text-sm font-medium text-red-700">
            @foreach($lines as $line)
                <p>{{ $line }}</p>
            @endforeach
        </div>
    </div>
</body>
</html>
