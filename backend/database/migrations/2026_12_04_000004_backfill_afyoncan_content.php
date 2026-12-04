<?php

use App\Models\Center;
use App\Models\Page;
use App\Models\SiteSettings;
use Illuminate\Database\Migrations\Migration;

/**
 * Mevcut Afyon Can Diyaliz kurulumunun bugünkü içeriğini veritabanına işler.
 * Bu dosya, koda gömülü Afyon Can metinlerinin bulunabileceği TEK yerdir.
 * Yalnızca boş alanları ve eksik kayıtları doldurur; dolu hiçbir şeyin üzerine yazmaz.
 */
return new class extends Migration
{
    public function up(): void
    {
        $row = SiteSettings::query()->whereKey('main')->first() ?? SiteSettings::query()->first();

        if (! self::shouldBackfill($row?->siteName, $row !== null, (string) config('app.url'))) {
            return;
        }

        $content = self::content();

        $row ??= (new SiteSettings)->forceFill(['id' => 'main']);
        foreach ($content['settings'] as $field => $value) {
            $current = $row->{$field};
            $empty = $current === null
                || (is_string($current) && trim($current) === '')
                || (is_array($current) && $current === []);
            if ($empty) {
                $row->{$field} = $value;
            }
        }
        $row->save();

        foreach ($content['pages'] as $slug => $page) {
            if (! Page::query()->where('slug', $slug)->exists()) {
                Page::create(['slug' => $slug] + $page);
            }
        }

        if (! Center::query()->exists()) {
            foreach ($content['centers'] as $i => $center) {
                Center::create($center + ['sortOrder' => $i]);
            }
        }
    }

    /**
     * Saf karar: bu kurulum mevcut Afyon Can kurulumu mu?
     * Kayıtlı ad "Afyon Can Diyaliz" ise ya da APP_URL Afyon Can alan adıysa (kayıttan bağımsız) evet.
     */
    public static function shouldBackfill(?string $storedSiteName, bool $rowExists, ?string $appUrl): bool
    {
        if ($rowExists && $storedSiteName === 'Afyon Can Diyaliz') {
            return true;
        }

        return self::isAfyoncanHost($appUrl);
    }

    private static function isAfyoncanHost(?string $appUrl): bool
    {
        $url = trim((string) $appUrl);
        if ($url === '') {
            return false;
        }
        if (! str_contains($url, '://')) {
            $url = '//'.$url;
        }
        $host = parse_url($url, PHP_URL_HOST);
        if (! is_string($host)) {
            return false;
        }
        $host = strtolower($host);

        return $host === 'afyoncandiyaliz.com' || str_ends_with($host, '.afyoncandiyaliz.com');
    }

    public function down(): void
    {
        // Geri alma yok: yönetici panelinden girilmiş içerik silinmemeli.
    }

    /** @return array{settings: array<string, mixed>, pages: array<string, array<string, mixed>>, centers: list<array<string, mixed>>} */
    public static function content(): array
    {
        return [
            'settings' => [
                'siteName' => 'Afyon Can Diyaliz',
                'logoUrl' => '/images/afyoncan-logo.png',
                'heroImageUrl' => '/images/hero.jpg',
                'faviconUrl' => '/images/afyoncan-favicon.ico',
                'brandColor' => '#0a3a82',
                'city' => 'Afyonkarahisar',
                'phone' => '0 272 213 30 09',
                'email' => 'afyoncan@gmail.com',
                'address' => 'Selçuklu Mah. Atatürk Cad. No: 54/A, Afyonkarahisar',
                'heroEyebrow' => 'Özel Diyaliz Merkezi',
                'heroTitle' => 'Güvenli, Modern ve Konforlu Diyaliz Hizmeti',
                'heroText' => 'Uzman hekim kadromuz, deneyimli hemşirelerimiz ve son teknoloji hemodiyaliz cihazlarımızla sağlığınız ve konforunuz için yanınızdayız.',
                'features' => [
                    ['title' => 'Uzman Sağlık Ekibi', 'text' => 'Nefroloji ve hemodiyaliz alanında deneyimli hekimler ve sertifikalı diyaliz hemşireleri ile kesintisiz takip.'],
                    ['title' => 'Modern Teknoloji & Hijyen', 'text' => 'Uluslararası standartlarda su arıtma sistemi, yüksek biyouyumlu cihazlar ve titiz enfeksiyon kontrolü.'],
                    ['title' => 'Ücretsiz Hasta Servisi', 'text' => 'Evinizden merkezimize ve seans sonrası evinize konforlu, klimalı servis araçlarımızla güvenli ulaşım.'],
                ],
                'seoDescription' => "Afyon Can Diyaliz'de hasta odaklı, güvenli ve konforlu hemodiyaliz hizmetleri.",
                'centersIntro' => 'Afyonkarahisar ve çevresinde modern diyaliz merkezlerimizle hizmetinizdeyiz.',
            ],
            'pages' => [
                'hakkimizda' => [
                    'title' => 'Hakkımızda',
                    'intro' => 'Afyon Can Diyaliz Merkezi olarak hasta güvenliği, etik değerler ve modern tıbbi yaklaşımla hizmet veriyoruz.',
                    'imageUrl' => '/images/bina.jpg',
                    'bodyHtml' => '<h2>Hasta Odaklı ve Güvenli Diyaliz</h2>'
                        . '<p>Afyon Can Diyaliz Merkezi, kronik böbrek yetmezliği tedavisi gören hastalarımıza uluslararası kalite standartlarında, konforlu ve güvenli hemodiyaliz hizmeti sunmak amacıyla kurulmuştur.</p>'
                        . '<p>Modern diyaliz salonlarımız, ileri düzey su arıtma sistemlerimiz, uzman hekimlerimiz ve deneyimli hemşire kadromuz ile her hastamızın tedavi sürecini bireysel ihtiyaçlarına göre titizlikle planlıyoruz.</p>'
                        . '<p>SGK anlaşmalı merkezimizde ücretsiz hasta servisi, seans içi ikramlar ve ferah bekleme alanlarıyla tedavi sürecinizi en konforlu hale getiriyoruz.</p>',
                ],
                'misyon-vizyon' => [
                    'title' => 'Misyon ve Vizyon',
                    'intro' => null,
                    'imageUrl' => null,
                    'bodyHtml' => '<h2>Misyonumuz</h2>'
                        . '<p>Bilimsel ve teknolojik gelişmeleri yakından takip ederek, hasta haklarına saygılı, etik değerlere bağlı, güvenli ve yüksek kaliteli hemodiyaliz hizmeti sunmak; hastalarımızın yaşam kalitesini en üst düzeye çıkarmaktır.</p>'
                        . '<h2>Vizyonumuz</h2>'
                        . '<p>Bölgemizde ve ülkemizde diyaliz hizmetlerinde referans gösterilen, hasta ve çalışan memnuniyetinde öncü, sürekli gelişen ve yenilikçi bir sağlık kuruluşu olmaktır.</p>',
                ],
                'amac-hedefler' => [
                    'title' => 'Amaç ve Hedefler',
                    'intro' => null,
                    'imageUrl' => null,
                    'bodyHtml' => '<h2>Hasta Güvenliği</h2>'
                        . '<p>Tüm klinik süreçlerde ulusal ve uluslararası hasta güvenliği standartlarını eksiksiz uygulamak.</p>'
                        . '<h2>Yüksek Tedavi Kalitesi</h2>'
                        . '<p>Güncel tıbbi cihazlar ve düzenli su kalitesi kontrolleri ile etkin hemodiyaliz sağlamak.</p>'
                        . '<h2>Sürekli Eğitim</h2>'
                        . '<p>Sağlık personelimizin mesleki gelişimini düzenli eğitim programlarıyla desteklemek.</p>'
                        . '<h2>Hasta ve Yakını Memnuniyeti</h2>'
                        . '<p>Güler yüzlü, şeffaf ve erişilebilir sağlık hizmeti sunarak güven ortamı oluşturmak.</p>'
                        . '<h2>Enfeksiyon Kontrolü</h2>'
                        . '<p>Hijyen ve sterilizasyon protokollerini en üst düzeyde sürdürmek.</p>'
                        . '<h2>Erişilebilir Hizmet</h2>'
                        . '<p>Ücretsiz servis ve esnek seans planlaması ile tedaviye erişimi kolaylaştırmak.</p>',
                ],
            ],
            'centers' => [
                ['name' => 'Afyon Can Diyaliz', 'description' => 'Selçuklu Mah. Atatürk Cad. No: 54/A, Afyonkarahisar', 'linkUrl' => null],
                ['name' => 'Afyon Diyaliz', 'description' => 'Afyonkarahisar merkezde modern hemodiyaliz hizmetleri.', 'linkUrl' => 'https://www.afyondiyaliz.com/'],
                ['name' => 'Sandıklı Diyaliz', 'description' => 'Sandıklı bölgesinde güvenli ve konforlu diyaliz merkezi.', 'linkUrl' => 'https://sandiklidiyaliz.com/'],
            ],
        ];
    }
};
