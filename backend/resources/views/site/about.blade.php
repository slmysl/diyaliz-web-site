@extends('layouts.site')
@section('title', 'Hakkımızda | Afyon Can Diyaliz')
@section('content')
<section class="bg-[#071d35] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Hakkımızda</h1>
        <p class="mt-3 max-w-2xl text-blue-100/85">Afyon Can Diyaliz Merkezi olarak hasta güvenliği, etik değerler ve modern tıbbi yaklaşımla hizmet veriyoruz.</p>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    <div class="grid items-center gap-10 lg:grid-cols-2">
        <div class="space-y-4 text-slate-700 leading-7">
            <h2 class="text-2xl font-bold text-[#0a3a82]">Hasta Odaklı ve Güvenli Diyaliz</h2>
            <p>Afyon Can Diyaliz Merkezi, kronik böbrek yetmezliği tedavisi gören hastalarımıza uluslararası kalite standartlarında, konforlu ve güvenli hemodiyaliz hizmeti sunmak amacıyla kurulmuştur.</p>
            <p>Modern diyaliz salonlarımız, ileri düzey su arıtma sistemlerimiz, uzman hekimlerimiz ve deneyimli hemşire kadromuz ile her hastamızın tedavi sürecini bireysel ihtiyaçlarına göre titizlikle planlıyoruz.</p>
            <p>SGK anlaşmalı merkezimizde ücretsiz hasta servisi, seans içi ikramlar ve ferah bekleme alanlarıyla tedavi sürecinizi en konforlu hale getiriyoruz.</p>
        </div>
        <div class="overflow-hidden rounded-2xl shadow-lg">
            <img src="/images/bina.jpg" alt="Afyon Can Diyaliz Binası" class="h-full w-full object-cover">
        </div>
    </div>
</section>
@endsection
