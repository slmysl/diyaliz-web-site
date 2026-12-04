@extends('layouts.site')
@section('title', $page['title'] . ' | ' . ($siteSettings['siteName'] ?? 'Diyaliz Merkezi'))
@section('content')
<section class="bg-[color:var(--brand-dark)] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">{{ $page['title'] }}</h1>
        @if(!empty($page['intro']))
            <p class="mt-3 max-w-2xl text-blue-100/85">{{ $page['intro'] }}</p>
        @endif
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    <div class="grid items-start gap-10 {{ !empty($page['imageUrl']) ? 'lg:grid-cols-2' : '' }}">
        <div class="space-y-4 leading-7 text-slate-700 [&_h2]:mt-6 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-[color:var(--brand)] [&_h2:first-child]:mt-0 [&_h3]:mt-4 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-[color:var(--brand)] [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[color:var(--brand)] [&_a]:underline">
            {!! app(\App\Services\HtmlSanitizer::class)->clean($page['bodyHtml']) !!}
        </div>
        @if(!empty($page['imageUrl']))
            <div class="overflow-hidden rounded-2xl shadow-lg">
                <img src="{{ $page['imageUrl'] }}" alt="{{ $page['title'] }}" class="h-full w-full object-cover">
            </div>
        @endif
    </div>
</section>
@endsection
