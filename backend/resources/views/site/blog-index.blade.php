@extends('layouts.site')
@section('title', 'Blog | ' . ($siteSettings['siteName'] ?? 'Diyaliz Merkezi'))
@section('content')
<section class="bg-[color:var(--brand-dark)] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Sağlık Rehberi & Blog</h1>
        <p class="mt-3 max-w-2xl text-blue-100/85">Diyaliz tedavisi, böbrek sağlığı ve beslenme hakkında bilgilendirici içerikler.</p>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    @if($posts->isEmpty())
        <p class="text-center text-slate-500">Henüz yayınlanmış blog yazısı bulunmamaktadır.</p>
    @else
        <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            @foreach($posts as $post)
                <a href="{{ route('site.blog.show', $post->slug) }}" class="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
                    @if($post->coverImage)
                        <div class="aspect-[16/10] overflow-hidden bg-slate-100">
                            <img src="{{ $post->coverImage }}" alt="{{ $post->title }}" class="h-full w-full object-cover transition duration-300 group-hover:scale-105">
                        </div>
                    @endif
                    <div class="p-6">
                        <h2 class="text-lg font-bold text-slate-900 group-hover:text-[color:var(--brand)]">{{ $post->title }}</h2>
                        @if($post->excerpt)
                            <p class="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{{ $post->excerpt }}</p>
                        @endif
                        <span class="mt-4 inline-block text-xs font-bold text-[color:var(--brand)]">Devamını Oku →</span>
                    </div>
                </a>
            @endforeach
        </div>
    @endif
</section>
@endsection
