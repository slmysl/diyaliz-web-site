@extends('layouts.site')
@section('title', 'Galeri | ' . ($siteSettings['siteName'] ?? 'Diyaliz Merkezi'))
@section('content')
<section class="bg-[color:var(--brand-dark)] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Galeri</h1>
        <p class="mt-3 max-w-2xl text-blue-100/85">Merkezimizden, diyaliz salonlarımızdan ve bekleme alanlarımızdan görüntüler.</p>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    @if($images->isEmpty())
        <p class="text-center text-slate-500">Henüz galeri görseli eklenmemiştir.</p>
    @else
        <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @foreach($images as $img)
                <button type="button" onclick="openLightbox('{{ e($img->imageUrl) }}', '{{ e($img->title) }}')" class="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm">
                    <div class="aspect-[4/3] overflow-hidden bg-slate-100">
                        <img src="{{ $img->imageUrl }}" alt="{{ $img->altText ?: $img->title }}" class="h-full w-full object-cover transition duration-300 group-hover:scale-105">
                    </div>
                    <div class="p-4">
                        <h2 class="text-sm font-bold text-slate-900">{{ $img->title }}</h2>
                        @if($img->description)
                            <p class="mt-1 text-xs text-slate-600">{{ $img->description }}</p>
                        @endif
                    </div>
                </button>
            @endforeach
        </div>
    @endif
</section>

<div id="lightbox" class="fixed inset-0 z-50 hidden items-center justify-center bg-black/80 p-4" onclick="closeLightbox()">
    <div class="relative max-w-4xl" onclick="event.stopPropagation()">
        <button type="button" onclick="closeLightbox()" class="absolute -top-10 right-0 text-sm font-bold text-white hover:text-cyan-300">Kapat ✕</button>
        <img id="lightbox-img" src="" alt="" class="max-h-[80vh] rounded-xl object-contain">
        <div id="lightbox-caption" class="mt-2 text-center text-sm font-medium text-white"></div>
    </div>
</div>
@endsection

@push('scripts')
<script>
function openLightbox(src, title) {
    document.getElementById('lightbox-img').src = src;
    document.getElementById('lightbox-caption').textContent = title || '';
    const lb = document.getElementById('lightbox');
    lb.classList.remove('hidden');
    lb.classList.add('flex');
}
function closeLightbox() {
    const lb = document.getElementById('lightbox');
    lb.classList.add('hidden');
    lb.classList.remove('flex');
}
</script>
@endpush
