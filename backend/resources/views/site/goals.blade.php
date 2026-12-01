@extends('layouts.site')
@section('title', 'Amaç ve Hedefler | Afyon Can Diyaliz')
@section('content')
<section class="bg-[#071d35] py-14 text-white">
    <div class="mx-auto max-w-7xl px-5 lg:px-8">
        <h1 class="text-3xl font-extrabold sm:text-4xl">Amaç ve Hedefler</h1>
    </div>
</section>
<section class="mx-auto max-w-7xl px-5 py-14 lg:px-8">
    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        @foreach([
            ['Hasta Güvenliği', 'Tüm klinik süreçlerde ulusal ve uluslararası hasta güvenliği standartlarını eksiksiz uygulamak.'],
            ['Yüksek Tedavi Kalitesi', 'Güncel tıbbi cihazlar ve düzenli su kalitesi kontrolleri ile etkin hemodiyaliz sağlamak.'],
            ['Sürekli Eğitim', 'Sağlık personelimizin mesleki gelişimini düzenli eğitim programlarıyla desteklemek.'],
            ['Hasta ve Yakını Memnuniyeti', 'Güler yüzlü, şeffaf ve erişilebilir sağlık hizmeti sunarak güven ortamı oluşturmak.'],
            ['Enfeksiyon Kontrolü', 'Hijyen ve sterilizasyon protokollerini en üst düzeyde sürdürmek.'],
            ['Erişilebilir Hizmet', 'Ücretsiz servis ve esnek seans planlaması ile tedaviye erişimi kolaylaştırmak.'],
        ] as [$title, $desc])
            <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 class="text-lg font-bold text-[#0a3a82]">{{ $title }}</h2>
                <p class="mt-2 text-sm leading-6 text-slate-600">{{ $desc }}</p>
            </div>
        @endforeach
    </div>
</section>
@endsection
