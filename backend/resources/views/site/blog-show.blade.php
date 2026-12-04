@extends('layouts.site')
@section('title', $post->title . ' | ' . ($siteSettings['siteName'] ?? 'Diyaliz Merkezi'))
@section('description', $post->metaDescription ?: $post->excerpt ?: $post->title)
@section('content')
<article class="mx-auto max-w-4xl px-5 py-12 lg:px-8">
    <a href="{{ route('site.blog') }}" class="text-sm font-bold text-[color:var(--brand)] hover:underline">← Tüm Blog Yazıları</a>
    <h1 class="mt-4 text-3xl font-extrabold text-slate-900 sm:text-4xl">{{ $post->title }}</h1>
    @if($post->publishedAt)
        <p class="mt-2 text-xs text-slate-500">{{ \Carbon\Carbon::parse($post->publishedAt)->format('d.m.Y') }}</p>
    @endif
    @if($post->coverImage)
        <div class="mt-6 overflow-hidden rounded-2xl">
            <img src="{{ $post->coverImage }}" alt="{{ $post->title }}" class="w-full object-cover">
        </div>
    @endif
    <div class="prose prose-slate mt-8 max-w-none leading-7 text-slate-700">
        {!! app(\App\Services\HtmlSanitizer::class)->clean($post->content) !!}
    </div>
</article>

@if($related->isNotEmpty())
<section class="border-t border-slate-200 bg-slate-50 py-12">
    <div class="mx-auto max-w-4xl px-5 lg:px-8">
        <h2 class="text-xl font-extrabold text-slate-900">Diğer Yazılar</h2>
        <div class="mt-6 grid gap-5 sm:grid-cols-3">
            @foreach($related as $item)
                <a href="{{ route('site.blog.show', $item->slug) }}" class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-[color:var(--brand)]">
                    <h3 class="text-sm font-bold text-slate-900">{{ $item->title }}</h3>
                </a>
            @endforeach
        </div>
    </div>
</section>
@endif
@endsection
