@extends('layouts.site')
@section('title', 'Doktorlarımız | ' . ($siteSettings['siteName'] ?? 'Diyaliz Merkezi'))
@section('content')
<section class="bg-[color:var(--brand-dark)] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Doktorlarımız</h1>
        <p class="mt-3 max-w-2xl text-blue-100/85">Deneyimli ve uzman hekim kadromuzla güvenli diyaliz hizmeti sunuyoruz.</p>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    @if($doctors->isEmpty())
        <p class="text-center text-slate-500">Henüz yayınlanmış doktor kaydı bulunmamaktadır.</p>
    @else
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @foreach($doctors as $doc)
                <article class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div class="aspect-[4/3] bg-slate-100">
                        @if($doc->imageUrl)
                            <img src="{{ $doc->imageUrl }}" alt="{{ $doc->name }}" class="h-full w-full object-cover">
                        @else
                            <div class="flex h-full items-center justify-center text-4xl font-bold text-slate-300">{{ mb_substr($doc->name, 0, 1) }}</div>
                        @endif
                    </div>
                    <div class="p-6">
                        <div class="text-xs font-bold uppercase tracking-wide text-[color:var(--brand)]">{{ $doc->title }}</div>
                        <h2 class="mt-1 text-lg font-extrabold text-slate-900">{{ $doc->name }}</h2>
                        @if($doc->specialty)
                            <div class="mt-1 text-sm font-medium text-slate-500">{{ $doc->specialty }}</div>
                        @endif
                        @if($doc->bio)
                            <p class="mt-3 text-sm leading-6 text-slate-600">{{ $doc->bio }}</p>
                        @endif
                    </div>
                </article>
            @endforeach
        </div>
    @endif
</section>
@endsection
