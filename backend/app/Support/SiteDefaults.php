<?php

namespace App\Support;

/**
 * Tarafsız (şirkete özel olmayan) site varsayılanları.
 */
final class SiteDefaults
{
    public const PAGES = [
        'hakkimizda' => ['title' => 'Hakkımızda', 'route' => 'site.about'],
        'misyon-vizyon' => ['title' => 'Misyon ve Vizyon', 'route' => 'site.mission'],
        'amac-hedefler' => ['title' => 'Amaç ve Hedefler', 'route' => 'site.goals'],
    ];

    public static function settings(): array
    {
        return [
            'siteName' => 'Diyaliz Merkezi',
            'city' => null,
            'logoUrl' => null,
            'heroImageUrl' => null,
            'faviconUrl' => null,
            'brandColor' => BrandColor::DEFAULT,
            'seoDescription' => 'Hasta odaklı, güvenli ve konforlu hemodiyaliz hizmetleri.',
            'heroEyebrow' => 'Özel Diyaliz Merkezi',
            'heroTitle' => 'Güvenli, Modern ve Konforlu Diyaliz Hizmeti',
            'heroText' => 'Uzman hekim kadromuz, deneyimli hemşirelerimiz ve son teknoloji hemodiyaliz cihazlarımızla sağlığınız ve konforunuz için yanınızdayız.',
            'features' => [
                ['title' => 'Uzman Sağlık Ekibi', 'text' => 'Nefroloji ve hemodiyaliz alanında deneyimli hekimler ve sertifikalı diyaliz hemşireleri ile kesintisiz takip.'],
                ['title' => 'Modern Teknoloji & Hijyen', 'text' => 'Uluslararası standartlarda su arıtma sistemi, yüksek biyouyumlu cihazlar ve titiz enfeksiyon kontrolü.'],
                ['title' => 'Ücretsiz Hasta Servisi', 'text' => 'Evinizden merkezimize ve seans sonrası evinize konforlu, klimalı servis araçlarımızla güvenli ulaşım.'],
            ],
            'centersIntro' => 'Modern diyaliz merkezlerimizle hizmetinizdeyiz.',
        ];
    }

    public static function page(string $slug): array
    {
        $pages = [
            'hakkimizda' => [
                'title' => 'Hakkımızda',
                'intro' => 'Hasta güvenliği, etik değerler ve modern tıbbi yaklaşımla hizmet veriyoruz.',
                'bodyHtml' => '<h2>Hasta Odaklı ve Güvenli Diyaliz</h2>'
                    . '<p>Merkezimiz, kronik böbrek yetmezliği tedavisi gören hastalarımıza uluslararası kalite standartlarında, konforlu ve güvenli hemodiyaliz hizmeti sunmak amacıyla kurulmuştur.</p>'
                    . '<p>Modern diyaliz salonlarımız, ileri düzey su arıtma sistemlerimiz, uzman hekimlerimiz ve deneyimli hemşire kadromuz ile her hastamızın tedavi sürecini bireysel ihtiyaçlarına göre titizlikle planlıyoruz.</p>'
                    . '<p>SGK anlaşmalı merkezimizde ücretsiz hasta servisi, seans içi ikramlar ve ferah bekleme alanlarıyla tedavi sürecinizi en konforlu hale getiriyoruz.</p>',
            ],
            'misyon-vizyon' => [
                'title' => 'Misyon ve Vizyon',
                'intro' => null,
                'bodyHtml' => '<h2>Misyonumuz</h2>'
                    . '<p>Bilimsel ve teknolojik gelişmeleri yakından takip ederek, hasta haklarına saygılı, etik değerlere bağlı, güvenli ve yüksek kaliteli hemodiyaliz hizmeti sunmak; hastalarımızın yaşam kalitesini en üst düzeye çıkarmaktır.</p>'
                    . '<h2>Vizyonumuz</h2>'
                    . '<p>Bölgemizde ve ülkemizde diyaliz hizmetlerinde referans gösterilen, hasta ve çalışan memnuniyetinde öncü, sürekli gelişen ve yenilikçi bir sağlık kuruluşu olmaktır.</p>',
            ],
            'amac-hedefler' => [
                'title' => 'Amaç ve Hedefler',
                'intro' => null,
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
        ];

        $page = $pages[$slug] ?? throw new \InvalidArgumentException("Bilinmeyen sayfa: {$slug}");
        $page['imageUrl'] = null;

        return $page;
    }

    public static function merge(?array $stored): array
    {
        $defaults = self::settings();
        $stored ??= [];
        $result = [];

        foreach ($defaults as $key => $default) {
            $value = $stored[$key] ?? null;

            if ($key === 'features') {
                $result[$key] = self::validFeatures($value) ? $value : $default;
                continue;
            }

            if (is_string($value) && trim($value) === '') {
                $value = null;
            }

            $result[$key] = $value ?? $default;
        }

        return $result;
    }

    private static function validFeatures(mixed $features): bool
    {
        if (! is_array($features) || count($features) !== 3 || ! array_is_list($features)) {
            return false;
        }

        foreach ($features as $item) {
            if (! is_array($item)) {
                return false;
            }
            foreach (['title' => 80, 'text' => 300] as $field => $max) {
                $v = $item[$field] ?? null;
                if (! is_string($v) || trim($v) === '' || mb_strlen($v) > $max) {
                    return false;
                }
            }
        }

        return true;
    }
}
