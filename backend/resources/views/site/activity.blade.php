@extends('layouts.site')
@section('title', 'Kurumsal Faaliyet Şeması | Afyon Can Diyaliz')
@section('content')
<section class="bg-[#071d35] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Kurumsal Faaliyet Şeması</h1>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    @include('site.partials.diagram', ['diagram' => $diagram])
</section>
@endsection
