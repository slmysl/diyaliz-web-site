@extends('layouts.site')
@php($pageTitle = $diagram['title'] ?? 'Kurumsal Faaliyet Şeması')
@section('title', $pageTitle . ' | ' . ($siteSettings['siteName'] ?? 'Diyaliz Merkezi'))
@section('content')
<section class="bg-[color:var(--brand-dark)] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">{{ $pageTitle }}</h1>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    @include('site.partials.diagram', ['diagram' => $diagram])
</section>
@endsection
