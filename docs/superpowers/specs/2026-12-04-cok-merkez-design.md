# Çok Merkezli Yapı — Tasarım

Tarih: 2026-12-04

## Amaç

Site kodu farklı diyaliz merkezlerine kopyalanacak. Her merkez **ayrı kurulum** (ayrı klasör,
veritabanı ve `.env`) olarak çalışır. Merkeze özgü her şey — logo, hero görseli, favicon, ana renk,
ana sayfa metinleri, içerik sayfaları, merkez listesi, marka adı — kod değişikliği olmadan admin
panelinden düzenlenebilmelidir.

Başarı ölçütleri:

- Yeni bir merkez: kodu kopyala → `.env` doldur → `php artisan site:install` → admin panelinden
  ayarları doldur. Hiçbir Blade/TS dosyasında "Afyon Can", "Afyonkarahisar" veya
  `afyoncandiyaliz.com` geçmez (yalnızca mevcut kurulumun verisinde, yani veritabanında kalır).
- Mevcut Afyon Can sitesi güncellemeden sonra **bugünkü görünümüyle aynı** kalır: migration,
  mevcut kurulum için bugünkü metin/görselleri veritabanına taşır.
- Ayarlar boşken yeni kurulum genel, tarafsız varsayılanlarla düzgün açılır.

## Kapsam dışı

- Tek kurulumdan birden fazla alan adına hizmet (multi-tenant).
- Renk dışında tema/yerleşim seçimi, yazı tipi seçimi.
- Doktorlar, blog, galeri, SSS (zaten panelden yönetiliyor).
- Şemalar (ayrı iş; `feature/sema-editoru`).

## Veri modeli

### `SiteSettings` (mevcut tek satır, `id = 'main'`) — yeni sütunlar

| Sütun              | Tür            | Not |
|--------------------|----------------|-----|
| `logoUrl`          | string(500) ?  | Yüklenen görsel yolu (`/media/branding/...`) |
| `heroImageUrl`     | string(500) ?  | |
| `faviconUrl`       | string(500) ?  | |
| `brandColor`       | string(7) ?    | `#rrggbb`; boşsa `#0a3a82` |
| `seoDescription`   | string(300) ?  | Varsayılan meta açıklaması |
| `heroEyebrow`      | string(120) ?  | Hero üst etiketi |
| `heroTitle`        | string(160) ?  | |
| `heroText`         | string(500) ?  | |
| `features`         | json ?         | Tam 3 öğe: `[{title ≤ 80, text ≤ 300}]` |
| `centersIntro`     | string(500) ?  | Merkezlerimiz sayfası üst açıklaması |

`siteName` varsayılanı migration'da `'Diyaliz Merkezi'` olarak değişir (mevcut satır etkilenmez).

### `Page` (yeni)

| Sütun      | Tür              | Not |
|------------|------------------|-----|
| `id`       | cuid             | |
| `slug`     | string(40) unique| `hakkimizda`, `misyon-vizyon`, `amac-hedefler` |
| `title`    | string(120)      | Sayfa başlığı (hero bandı ve `<title>`) |
| `intro`    | string(500) ?    | Başlık altı kısa açıklama |
| `bodyHtml` | longText         | Temizlenmiş HTML |
| `imageUrl` | string(500) ?    | İsteğe bağlı yan görsel |
| `updatedAt`| dateTime(3)      | |

Slug listesi sabittir (kodda); admin yeni sayfa ekleyemez — menü ve rotalar bu üç sayfaya bağlıdır.

### `Center` (yeni)

| Sütun       | Tür            | Not |
|-------------|----------------|-----|
| `id`        | cuid           | |
| `name`      | string(120)    | |
| `description` | string(500)  | |
| `linkUrl`   | string(500) ?  | `https://...` veya boş (boşsa "İletişim ve Yol Tarifi" iç bağlantısı) |
| `sortOrder` | int            | |
| `createdAt`, `updatedAt` | dateTime(3) | |

## Görseller

- `MediaUploadService` yeni kategori `branding` alır (en fazla 2400×1600, WebP, kalite 86).
  Favicon da WebP olarak saklanır (modern tarayıcılar destekler); `/favicon.ico` yalnızca kayıt
  yoksa kullanılır.
- Yeni uç nokta `POST /api/admin/site-settings/upload` (izin `site-settings.upload`) ve
  `POST /api/admin/pages/upload` (izin `pages.upload`), mevcut upload controller kalıbıyla.

## HTML temizleme

- Yeni `App\Services\HtmlSanitizer::clean(string $html): string` — PHP 8.4 `Dom\HTMLDocument`
  ile izin listesi: `p, br, h2, h3, h4, strong, b, em, i, u, s, ul, ol, li, blockquote, a, hr`.
  `a` için yalnızca `href` (`http`, `https`, `mailto`, `tel` şemaları veya `/` ile başlayan yol),
  çıktıya `rel="noopener noreferrer"` eklenir; `target="_blank"` korunur. Diğer tüm öznitelikler,
  `style`, `script`, `iframe`, yorumlar atılır; izin verilmeyen etiketlerin metni korunur.
- `Page.bodyHtml` kaydedilirken temizlenir. Blog içeriği (`blog-show.blade.php:17`) ekrana
  basılırken de aynı temizleyiciden geçer (mevcut güvenlik açığının kapatılması); blogun kendi
  biçimlendirmesi (TipTap: başlık, liste, hizalama) bozulmamalı — hizalama için `p`/`h*` üzerinde
  `style="text-align:..."` değerleri `left|center|right|justify` ile sınırlı olarak korunur.

## Ana renk

- Layout `<head>` içinde `:root { --brand: <brandColor>; --brand-dark: <türetilmiş>; }`.
  Koyu ton: HSL'de açıklık %22'ye çekilerek türetilir (bugünkü `#071d35` ≈ `#0a3a82`'nin koyusu).
- Blade ve admin girişindeki `#0a3a82` / `#071d35` sabitleri Tailwind keyfi değerleriyle
  `[var(--brand)]` / `[var(--brand-dark)]` kullanımlarına çevrilir (ör. `text-[var(--brand)]`,
  `bg-[var(--brand-dark)]`). Admin panel React bileşenleri (`src/app/admin`) kapsam dışı — panel
  rengi tüm merkezlerde aynı kalabilir.
- Doğrulama: `#rrggbb`; beyaz zemin üzerindeki kontrast oranı < 4.5 ise reddedilir
  ("Seçilen renk beyaz zemin üzerinde okunaklı değil. Daha koyu bir renk seçin.").

## Admin arayüzü

- **Site Ayarları** sayfasına iki yeni bölüm:
  - *Marka*: logo, hero görseli, favicon (yükle / kaldır, önizleme), ana renk (renk seçici + hex
    girişi + önizleme), SEO açıklaması.
  - *Ana Sayfa*: hero üst etiketi, başlık, açıklama; 3 özellik kartı.
  - *Merkezlerimiz sayfası*: üst açıklama.
- **Sayfalar** (yeni, `/admin/sayfalar`): üç sayfa sekmesi; başlık, kısa açıklama, TipTap gövde
  (blogdaki editör bileşeni yeniden kullanılır), görsel yükle/kaldır, Kaydet.
- **Merkezler** (yeni, `/admin/merkezler`): liste; ekle / düzenle / sil / sırala (↑ ↓).
- İzinler: `site-settings.upload`, `pages.view`, `pages.edit`, `pages.upload`, `centers.view`,
  `centers.create`, `centers.edit`, `centers.delete` — `AdminPermissionService`,
  `src/lib/admin-permissions.ts`, `RolePermissionsPanel.tsx`'e eklenir.

## Site tarafı

- `SiteController::siteSettings()` yeni alanları da döndürür; varsayılanlar tek bir yerde
  (`App\Support\SiteDefaults`) tanımlanır ve tarafsızdır (ör. hero başlığı "Güvenli, Modern ve
  Konforlu Diyaliz Hizmeti", özellik kartları bugünkü genel metinler, `siteName` "Diyaliz Merkezi").
- Tüm sayfa `<title>`'ları `{Sayfa} | {siteName}` biçiminde; sabit "Afyon Can Diyaliz" kalmaz.
- `about`, `mission`, `goals` sayfaları `Page` kaydından çizilir; kayıt yoksa `SiteDefaults`'taki
  tarafsız metin gösterilir.
- `centers` sayfası `Center` listesinden; liste boşsa yalnızca iletişim bilgisiyle tek kart.
- `og:image` = hero görseli (yoksa `/images/hero.jpg`); `canonical` / `og:url` `url()` ile
  (`APP_URL`). `src/lib/site-seo.ts` içindeki `SITE_ORIGIN` ve `next.config.ts` yönlendirmeleri
  Laravel sitesini etkilemez; `SITE_ORIGIN` `NEXT_PUBLIC_SITE_URL` ortam değişkeninden okunur,
  `next.config.ts` alan adı yönlendirmesi ortam değişkenine bağlanır.
- Admin giriş ekranı ve admin kabuğundaki logo/ad `SiteSettings`'ten gelir
  (`admin.spa` görünümü `data-brand` ile logo ve site adını React'e geçirir; `AdminBrandLogo`
  bunu kullanır).

## Mevcut kurulumun korunması

Migration `2026_12_04_000004_backfill_afyoncan_content` yalnızca mevcut Afyon Can kurulumunda
çalışır: `SiteSettings.siteName` değeri `'Afyon Can Diyaliz'` ise **veya** `SiteSettings` satırı
yoksa ve `APP_URL` alan adı `afyoncandiyaliz.com` ile bitiyorsa. Bu durumda bugünkü metinleri/görselleri veritabanına yazar:
logo `/images/afyoncan-logo.png`, hero `/images/hero.jpg`, hero ve özellik metinleri, üç içerik
sayfasının bugünkü metni (HTML'e çevrilmiş), üç merkez kartı, merkezler üst açıklaması,
"Afyonkarahisar Özel Diyaliz Merkezi" etiketi. Böylece güncelleme sonrası site değişmez.
`down()` hiçbir şey silmez.

## Kurulum komutu

`php artisan site:install`:
1. `migrate --force`, 2. `db:seed --class=DiagramSeeder`, 3. `SiteSettings` satırı yoksa
varsayılanla oluşturur, 4. süper yönetici yoksa ad / e-posta / parola sorar ve oluşturur
(parola en az 12 karakter, onaylı). Tekrar çalıştırılırsa var olan veriye dokunmaz.
README'ye "Yeni merkez kurulumu" bölümü eklenir.

## Test

- Unit: `HtmlSanitizerTest` (script/iframe/onclick/javascript: href atılır, izinli etiketler ve
  Türkçe metin korunur, text-align korunur, diğer style atılır), `BrandColorTest` (koyu ton
  türetme, kontrast reddi).
- Feature (veritabanı gerektirir): site ayarları yeni alanların doğrulaması ve kaydı, upload
  izinleri, sayfalar ve merkezler API'si (izin, doğrulama, sıralama), site sayfalarının varsayılan
  ve kayıtlı içerikle çizilmesi, blog içeriğinde `<script>` basılmaması, backfill migration'ının
  yalnızca Afyon Can kurulumunda çalışması, `site:install` komutunun idempotent olması.
- Grep kontrolü: `backend/resources`, `backend/app`, `src/` altında "Afyon Can",
  "Afyonkarahisar", "afyoncandiyaliz" geçmez (backfill migration ve bu belge hariç).
- Tarayıcı: ana renk değiştirildiğinde site renklerinin değiştiği, logo/hero değişiminin
  görüldüğü kontrol edilir.
