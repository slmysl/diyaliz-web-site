# Çok Merkezli Yapı Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Merkeze özgü marka, görsel, renk, ana sayfa metinleri, içerik sayfaları ve merkez listesini admin panelinden yönetilebilir yapmak; koddaki sabit "Afyon Can" izlerini kaldırmak; mevcut sitenin görünümünü korumak.

**Architecture:** `SiteSettings` tek satırına marka/ana sayfa alanları eklenir; yeni `Page` ve `Center` tabloları içerik sayfalarını ve merkez listesini tutar. Varsayılanlar tek yerde (`SiteDefaults`). Blade layout ana rengi CSS değişkenine bağlar. Bir backfill migration mevcut Afyon Can içeriğini veritabanına taşır; `site:install` yeni merkez kurulumunu yapar.

**Tech Stack:** Laravel 13 (PHP 8.4, MySQL), Blade + Tailwind v4, Vite, React admin (TipTap).

**Spec:** `docs/superpowers/specs/2026-12-04-cok-merkez-design.md`

## Global Constraints

- Tablo/sütun adlandırması mevcut kalıpta: PascalCase tablo (`Page`, `Center`), camelCase sütun, `HasCuidV1`, `string('id', 30)->collation('utf8mb4_0900_bin')`, `dateTime(..., 3)`.
- Admin controller'lar FaqController kalıbında: `allowed()/denied()/origin()/error()`, hata yanıtı `{ "success": false, "error": "<Türkçe>" }`.
- Yeni izinler (tam liste): `site-settings.upload`, `pages.view`, `pages.edit`, `pages.upload`, `centers.view`, `centers.create`, `centers.edit`, `centers.delete` → `AdminPermissionService::PERMISSIONS`, `src/lib/admin-permissions.ts`, `RolePermissionsPanel.tsx` (gruplar: "Site Ayarları"na upload; yeni "Sayfa Yönetimi", "Merkez Yönetimi").
- Sayfa slug'ları sabit: `hakkimizda` (rota `site.about`), `misyon-vizyon` (`site.mission`), `amac-hedefler` (`site.goals`).
- Görseller `MediaUploadService` kategorisi `branding` (2400×1600, WebP kalite 86) ve `pages` (1600×1600, 82).
- Ana renk varsayılanı `#0a3a82`; koyu ton = HSL açıklığı 0.22; beyaz zeminde kontrast < 4.5 → 400 "Seçilen renk beyaz zemin üzerinde okunaklı değil. Daha koyu bir renk seçin."
- Veritabanı gerektiren testler yazılır ama bu ortamda çalıştırılamaz (test DB parolası yok — kullanıcı kararı). Her görevde DB'siz doğrulama: unit testler, `php -l`, `php artisan route:list`, scratchpad'de DB'siz görünüm render betikleri, `npm run build`.
- Uygulama farklı şirketlere satılır; her şirket ayrı alan adı + ayrı kurulum + ayrı veritabanı. Yeni kurulumun varsayılanları `public/images` altındaki Afyon Can görsellerine (`afyoncan-logo.png`, `hero.jpg`, `bina.jpg`, WhatsApp fotoğrafları) **hiç başvurmaz**: hero görseli yoksa marka rengi degrade zemin, logo yoksa `logo-placeholder.svg`, `og:image` yoksa etiket basılmaz. Bu görseller yalnızca backfill ile Afyon Can veritabanına yazılan yollarla kullanılır.
- Next.js genel site sayfaları (`src/app/(site)`, `src/app/(admin-login)`) yayında değil (canlı site Laravel); kapsam dışıdır. "Afyon" grep kontrolü `backend/app`, `backend/resources`, `backend/routes`, `backend/config`, `src/app/admin`, `src/components/admin`, `src/lib` ile sınırlıdır; backfill migration hariç.

## Review Focus

- Mevcut canlı kurulum güncellendiğinde görünümün değişmemesi (logo, hero, metinler, merkez kartları, renk) → Task 8 backfill testi + DB'siz render karşılaştırması.
- Kötü niyetli/bozuk HTML (onerror, javascript: href, `<svg>`, iç içe script, `style="position:fixed"`) sayfalarda ve blogda çalışmamalı; Türkçe metin ve TipTap biçimlendirmesi bozulmamalı → Task 1 testleri.
- Çok açık ana renk (ör. `#ffff00`) ve geçersiz hex (`#fff`, `red`, `#12345g`) reddedilmeli; büyük harfli hex (`#0A3A82`) kabul edilip küçük harfe normalize edilmeli → Task 2 ve Task 4 testleri.
- Yeni kurulum çıktısında `/images/afyoncan-logo.png`, `/images/hero.jpg`, `/images/bina.jpg` geçmemeli → Task 6 DB'siz render betiği.
- Ayarlar hiç yokken (yeni kurulum, `SiteSettings` satırı yok, `Page`/`Center` boş) tüm site sayfaları 200 dönmeli ve "Afyon" içermemeli → Task 6 DB'siz render betiği.
- Merkez bağlantısında `javascript:` veya şemasız URL reddedilmeli → Task 5 testi.

---

### Task 1: HTML temizleyici ve blogda kullanımı

**Files:**
- Create: `backend/app/Services/HtmlSanitizer.php`
- Modify: `backend/resources/views/site/blog-show.blade.php:17` (`{!! app(\App\Services\HtmlSanitizer::class)->clean($post->content) !!}`)
- Test: `backend/tests/Unit/HtmlSanitizerTest.php`

**Interfaces:**
- Produces: `App\Services\HtmlSanitizer::clean(string $html): string`.

- [ ] **Step 1: Failing tests** (`HtmlSanitizerTest`, PHPUnit `TestCase`):
  - `test_keeps_allowed_formatting`: `<h2>Başlık</h2><p><strong>Kalın</strong> <em>İtalik</em></p><ul><li>Bir</li></ul><blockquote>Söz</blockquote><hr>` → aynı yapı (çıktı `assertStringContainsString` ile her parça).
  - `test_removes_script_and_iframe_with_content`: `<p>a</p><script>alert(1)</script><iframe src="x"></iframe>` → `<p>a</p>`, "alert" yok.
  - `test_strips_event_handlers_and_unknown_attributes`: `<p onclick="x" class="c" id="i">t</p>` → `<p>t</p>`.
  - `test_unwraps_disallowed_tags_keeping_text`: `<div><span>Türkçe ĞÜŞİÖÇ</span></div>` → `Türkçe ĞÜŞİÖÇ` var, `<div`/`<span` yok.
  - `test_links_allow_safe_schemes_only`: `javascript:alert(1)`, `data:text/html,x`, `  JaVaScRiPt:x` href'leri atılır (a'nın metni kalır); `https://ornek.com`, `mailto:a@b.c`, `tel:+90`, `/iletisim` korunur ve `rel="noopener noreferrer"` eklenir; `target="_blank"` korunur, başka target atılır.
  - `test_keeps_only_text_align_style`: `<p style="text-align: center; color:red">x</p>` → `style="text-align:center"`; `<p style="position:fixed">` → style yok; `<h2 style="text-align:justify">` korunur.
  - `test_svg_and_img_removed`: `<img src=x onerror=alert(1)><svg onload=alert(1)><circle/></svg>` → çıktıda `<img`, `<svg`, `onerror`, `onload` yok.
  - `test_empty_and_plain_text`: `''` → `''`; `düz metin` → `düz metin`.

- [ ] **Step 2: Run** `php vendor/bin/phpunit --filter=HtmlSanitizerTest` (backend/) — Expected: FAIL (class not found).

- [ ] **Step 3: Implement** — `Dom\HTMLDocument::createFromString('<!DOCTYPE html><body>'.$html, LIBXML_NOERROR)` ile ayrıştır, gövde çocuklarını özyinelemeli yeni belgeye kopyala: izinli etiket → aynı etiket + izinli öznitelikler; `script, style, iframe, object, embed, svg, math, template, noscript, img, video, audio, form, input, button, textarea, select` → içeriğiyle birlikte atılır; diğer etiketler → çocukları açılarak (unwrap) kopyalanır; yorumlar atılır. Çıktı `body` innerHTML'i.

- [ ] **Step 4: Run** test — Expected: PASS. Blog görünümünü scratchpad DB'siz render betiğiyle `content` = `<p>a</p><script>x</script>` için çalıştır: çıktıda `<script>x` yok.

- [ ] **Step 5: Commit** — `Add HTML sanitizer and apply it to blog content`

### Task 2: Ana renk yardımcıları

**Files:**
- Create: `backend/app/Support/BrandColor.php`
- Test: `backend/tests/Unit/BrandColorTest.php`

**Interfaces:**
- Produces: `BrandColor::normalize(?string $hex): ?string` (`#rrggbb` küçük harf; geçersizse null), `BrandColor::dark(string $hex): string` (HSL L=0.22, aynı H/S), `BrandColor::contrastOnWhite(string $hex): float` (WCAG), `BrandColor::DEFAULT = '#0a3a82'`, `BrandColor::MIN_CONTRAST = 4.5`.

- [ ] **Step 1: Failing tests**: `normalize('#0A3A82') === '#0a3a82'`; `normalize('#fff')`, `normalize('red')`, `normalize('#12345g')`, `normalize('')`, `normalize(null)` → null; `contrastOnWhite('#0a3a82') > 4.5`; `contrastOnWhite('#ffff00') < 4.5`; `dark('#0a3a82')` hex biçiminde ve `contrastOnWhite(dark(x)) > contrastOnWhite(x)`; `dark('#000000') === '#383838'` değil — siyah için doygunluk 0 → `#383838` ✔ (L 0.22 → 56/255 ≈ `#383838`).
- [ ] **Step 2: Run** `--filter=BrandColorTest` — FAIL.
- [ ] **Step 3: Implement** (RGB↔HSL dönüşümü, göreli parlaklık formülü).
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** — `Add brand color normalization, dark shade and contrast helpers`

### Task 3: Veri modeli ve varsayılanlar

**Files:**
- Create: `backend/database/migrations/2026_12_04_000002_add_branding_to_site_settings.php` (spec tablosundaki sütunlar + `city string(80) ?`; `siteName` varsayılanı `'Diyaliz Merkezi'`)
- Create: `backend/database/migrations/2026_12_04_000003_create_page_and_center_tables.php`
- Create: `backend/app/Models/Page.php`, `backend/app/Models/Center.php`
- Modify: `backend/app/Models/SiteSettings.php` (fillable + `features => array` cast)
- Create: `backend/app/Support/SiteDefaults.php`
- Test: `backend/tests/Unit/SiteDefaultsTest.php`

**Interfaces:**
- Produces: `Page` (fillable `slug,title,intro,bodyHtml,imageUrl`; `CREATED_AT=null`), `Center` (fillable `name,description,linkUrl,sortOrder`), `SiteDefaults::settings(): array` (tüm SiteSettings alanlarının tarafsız varsayılanı: `siteName 'Diyaliz Merkezi'`, `city null`, `brandColor '#0a3a82'`, `heroEyebrow 'Özel Diyaliz Merkezi'`, `heroTitle 'Güvenli, Modern ve Konforlu Diyaliz Hizmeti'`, `heroText` bugünkü genel metin, `features` bugünkü 3 kart, `seoDescription 'Hasta odaklı, güvenli ve konforlu hemodiyaliz hizmetleri.'`, `centersIntro 'Modern diyaliz merkezlerimizle hizmetinizdeyiz.'`, görseller null), `SiteDefaults::PAGES` (slug → `['title','route']`), `SiteDefaults::page(string $slug): array` (`title, intro, bodyHtml, imageUrl=null` — bugünkü metinlerin "Afyon Can" yerine "merkezimiz" ile yazılmış tarafsız HTML'i), `SiteDefaults::merge(?array $stored): array` (null/boş-string alanları varsayılanla doldurur; `features` tam 3 öğe değilse varsayılan).
- Unique: `Page.slug`; `Center` index `sortOrder`.

- [ ] **Step 1: Failing tests** (`SiteDefaultsTest`, DB'siz): `merge(null)` tüm anahtarları içerir; `merge(['siteName'=>'  ','heroTitle'=>'X'])['siteName'] === 'Diyaliz Merkezi'` ve `heroTitle === 'X'`; `merge(['features'=>[['title'=>'a','text'=>'b']]])['features']` 3 öğe (varsayılan); `PAGES` anahtarları `['hakkimizda','misyon-vizyon','amac-hedefler']`; her `page($slug)` HTML'i `HtmlSanitizer::clean` sonrası değişmez; hiçbir varsayılan değer (özyinelemeli) "Afyon" içermez.
- [ ] **Step 2: Run** `--filter=SiteDefaultsTest` — FAIL.
- [ ] **Step 3: Implement** migrations, modeller, `SiteDefaults`.
- [ ] **Step 4: Run** — PASS; `php -l` yeni dosyalar.
- [ ] **Step 5: Commit** — `Add branding columns, Page and Center models, neutral site defaults`

### Task 4: Site ayarları API'si ve marka görsel yükleme

**Files:**
- Modify: `backend/app/Http/Controllers/Api/V1/Admin/SiteSettingsController.php` (show: `SiteDefaults::merge` ile tüm alanlar; update: yeni alanların doğrulaması)
- Modify: `backend/app/Services/MediaUploadService.php` (kategoriler `branding`, `pages`)
- Modify: `backend/app/Http/Controllers/Api/V1/Admin/MediaUploadController.php` (`branding()` → `site-settings.upload`, `pages()` → `pages.upload`)
- Modify: `backend/routes/api.php` (`POST /site-settings/upload`, `POST /pages/upload`)
- Modify: izin dosyaları (Global Constraints; bu görevde yalnızca `site-settings.upload` ve `pages.upload` değil — tüm 8 izin bir kerede eklenir)
- Test: `backend/tests/Feature/SiteSettingsBrandingApiTest.php`

**Interfaces:**
- Consumes: Task 2 `BrandColor`, Task 3 `SiteDefaults`, `SiteSettings`.
- Produces: `PUT /api/admin/site-settings` ek alanlar: `logoUrl, heroImageUrl, faviconUrl` (null veya `/media/branding/` ile başlayan ya da `/images/` ile başlayan yol, ≤ 500), `brandColor` (null veya `BrandColor` geçerli + kontrast), `seoDescription ≤ 300`, `heroEyebrow ≤ 120`, `heroTitle ≤ 160`, `heroText ≤ 500`, `centersIntro ≤ 500`, `city ≤ 80`, `features` (null veya tam 3 öğe `{title 1..80, text 1..300}`). Boş string → null. `POST /api/admin/site-settings/upload` → `{success, imageUrl}`.

- [ ] **Step 1: Failing tests** (DB): yeni alanlar kaydedilir ve `GET` ile döner; `brandColor '#0A3A82'` → `'#0a3a82'` saklanır; `'#ffff00'` → 400 ve mesaj spec'teki metin; `'red'` → 400; `features` 2 öğe → 400; `logoUrl 'https://evil.test/x.png'` → 400; `logoUrl '/images/afyoncan-logo.png'` → 200; upload: izinsiz EDITOR 403, SUPER_ADMIN 1×1 PNG → 200 ve `imageUrl` `/media/branding/` ile başlar.
- [ ] **Step 2:** `php -l` testler (DB testleri koşulamaz — Global Constraints).
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** `php -l`, `php artisan route:list --path=api/admin/site-settings`, `php artisan route:list --path=api/admin/pages`; mevcut `SiteSettingsController` alan sınırları (`siteName 150` vb.) korunur.
- [ ] **Step 5: Commit** — `Extend site settings API with branding fields and uploads`

### Task 5: Sayfalar ve Merkezler API'si

**Files:**
- Create: `backend/app/Http/Controllers/Api/V1/Admin/PageController.php` (`index`, `update(slug)`)
- Create: `backend/app/Http/Controllers/Api/V1/Admin/CenterController.php` (`index`, `store`, `update(id)`, `destroy(id)`, `reorder`)
- Modify: `backend/routes/api.php`
- Test: `backend/tests/Feature/AdminPagesCentersApiTest.php`

**Interfaces:**
- Consumes: `HtmlSanitizer`, `SiteDefaults::PAGES/page()`, `Page`, `Center`.
- Produces: `GET /api/admin/pages` → `{success, pages:[{slug,title,intro,bodyHtml,imageUrl,updatedAt|null}]}` (kayıt yoksa `SiteDefaults::page` ile, sırası `PAGES`); `PUT /api/admin/pages/{slug}` (`title 1..120`, `intro ≤ 500|null`, `bodyHtml ≤ 100000` → temizlenir, `imageUrl` null veya `/media/pages/` / `/images/` yolu) → `updateOrCreate`; bilinmeyen slug 404. `GET /api/admin/centers` (sortOrder sıralı), `POST /api/admin/centers` (`name 1..120`, `description 1..500`, `linkUrl` null veya `https?://` ile başlayan geçerli URL ≤ 500; yeni kayıt sona), `PATCH /api/admin/centers/{id}`, `DELETE /api/admin/centers/{id}`, `PUT /api/admin/centers/order` (`{ids: string[]}` — mevcut id'lerin tam permütasyonu değilse 400). İzinler: pages.view/edit, centers.view/create/edit/delete (reorder → edit).

- [ ] **Step 1: Failing tests** (DB): sayfa kaydı `bodyHtml` içindeki `<script>` atılarak saklanır; bilinmeyen slug 404; izinsiz 403; merkez oluştur/güncelle/sil; `linkUrl 'javascript:alert(1)'` ve `'ornek.com'` → 400; reorder eksik id → 400, doğru permütasyon → sıralar.
- [ ] **Step 2–4:** `php -l`, route:list.
- [ ] **Step 5: Commit** — `Add admin pages and centers APIs`

### Task 6: Site görünümleri

**Files:**
- Modify: `backend/app/Http/Controllers/Web/SiteController.php` (`siteSettings()` → `SiteDefaults::merge` + `brandDark`; `about/mission/goals` → `page` verisi; `centers` → `Center` listesi; hepsi `try/catch` ile DB'siz varsayılana düşer)
- Modify: `backend/resources/views/layouts/site.blade.php` (`:root{--brand;--brand-dark}`, logo, favicon, og:image, meta description, şehir, iletişim varsayılanları yalnızca ayardan — boşsa ilgili öğe gizlenir)
- Create: `backend/resources/views/site/page.blade.php` (üç içerik sayfası için ortak şablon: hero bandı başlık+intro, `{!! $page['bodyHtml'] !!}` (kaydederken temizlenmiş; varsayılanlar da temiz) `prose` benzeri stil, isteğe bağlı görsel)
- Delete: `about.blade.php`, `mission.blade.php`, `goals.blade.php` (yerini `page.blade.php` alır)
- Modify: `home.blade.php` (hero görseli/metinleri, özellik kartları), `centers.blade.php`, tüm `site/*.blade.php` başlıkları (`{Sayfa} | {siteName}`), `activity/org` başlıkları
- Modify: tüm `#0a3a82` → `var(--brand)`, `#071d35` → `var(--brand-dark)` (Tailwind keyfi değer: `text-[var(--brand)]`, `bg-[var(--brand-dark)]`, `hover:text-[var(--brand)]` vb.) `backend/resources/views/**` içinde
- Test: `backend/tests/Feature/SitePagesBrandingTest.php` (DB) + scratchpad DB'siz render betiği

**Interfaces:**
- Consumes: Task 3, Task 1.
- Produces: view değişkenleri `siteSettings` (merge edilmiş, `brandDark` dahil), `page` (`title,intro,bodyHtml,imageUrl`), `centers` (liste).

- [ ] **Step 1: Failing checks**: DB testleri — ana sayfa kayıtlı `heroTitle`'ı gösterir; `brandColor '#123456'` → `--brand:#123456`; `Page` kaydı sayfada görünür; merkez listesi görünür; boş liste → iletişim kartı. DB'siz betik (scratchpad, `title-check.php` kalıbında): her site görünümü `SiteDefaults` ile render edilir; çıktılarda "Afyon" yok, `#0a3a82`/`#071d35` sabiti yok (yalnızca `:root` içindeki değer hariç), `<title>` `| Diyaliz Merkezi` ile biter. Çalıştır — Expected: FAIL.
- [ ] **Step 2: Implement.**
- [ ] **Step 3:** DB'siz betik PASS; `npm run build` (Tailwind yeni keyfi sınıfları üretir); `grep -rn "0a3a82\|071d35" backend/resources/views` → yalnızca layout `:root` varsayılanı.
- [ ] **Step 4: Commit** — `Render site from branding settings, pages and centers`

### Task 7: Admin arayüzü

**Files:**
- Modify: `src/app/admin/site-ayarlari/page.tsx` (bölümler: Marka — logo/hero/favicon yükle/kaldır + önizleme, ana renk `<input type=color>` + hex + 400 hatasını gösterme, SEO açıklaması, şehir; Ana Sayfa — hero alanları + 3 kart; Merkezlerimiz sayfası — üst açıklama)
- Create: `src/components/admin/ImageUploadField.tsx` (`{label, value: string|null, uploadUrl: string, onChange(url|null), disabled}` — doktorlar sayfasındaki FormData yükleme kalıbı)
- Create: `src/app/admin/sayfalar/page.tsx` (üç sekme; başlık, kısa açıklama, `BlogContentEditor`, `ImageUploadField` (`/api/admin/pages/upload`), Kaydet; kaydedilmemiş değişiklik uyarısı şemalar sayfasındaki gibi)
- Create: `src/app/admin/merkezler/page.tsx` (liste + form; ↑ ↓ ile `PUT /centers/order`)
- Modify: `backend/resources/js/admin-entry.tsx` (`pages`, `centers`), `AdminWebController` + `routes/web.php` (`/admin/sayfalar` → `admin.pages`, `/admin/merkezler` → `admin.centers`), `AdminShell.tsx` menü ("Sayfalar" `FileStack`, "Merkezler" `Building2`, Şemalar'dan sonra)
- Modify: `backend/resources/views/admin/spa.blade.php` ve `admin/login.blade.php`, `layouts/admin.blade.php` (başlık ve logo `SiteSettings`'ten; spa `data-brand='{"siteName","logoUrl"}'`), `src/components/admin/AdminBrandLogo.tsx` (`#admin-root[data-brand]`'tan okur; yoksa `/images/logo-placeholder.svg`), `src/app/admin/AdminShell.tsx` üst bilgideki sabit "Afyon Can Diyaliz" yazısı
- Create: `backend/public/images/logo-placeholder.svg` (site adı yazmayan nötr logo işareti)

**Interfaces:**
- Consumes: Task 4/5 API'leri.

- [ ] **Step 1: Implement.**
- [ ] **Step 2:** `npm run build` temiz.
- [ ] **Step 3: Browser check** — mock-API harness (scratchpad `editor-harness` kalıbı): site ayarları kaydı doğru gövdeyi gönderir (renk, 3 kart, görseller); yükleme alanı dönen `imageUrl`'ı önizler ve kaldır → null; sayfalar editörü HTML'i kaydeder, sekme uyarısı çalışır; merkez ekle/sil/sırala doğru istekleri gönderir; 400 hata mesajı gösterilir.
- [ ] **Step 4: Commit** — `Add admin branding, pages and centers management`

### Task 8: Mevcut kurulumun korunması, kurulum komutu, README

**Files:**
- Create: `backend/database/migrations/2026_12_04_000004_backfill_afyoncan_content.php`
- Create: `backend/app/Console/Commands/SiteInstall.php` (`site:install`)
- Modify: `README.md` (Yeni merkez kurulumu bölümü)
- Test: `backend/tests/Feature/AfyoncanBackfillTest.php`, `backend/tests/Feature/SiteInstallCommandTest.php`

**Interfaces:**
- Produces: backfill koşulu spec'teki gibi (`siteName === 'Afyon Can Diyaliz'` veya satır yok ve `APP_URL` host'u `afyoncandiyaliz.com` ile bitiyor). Yazdıkları: `logoUrl '/images/afyoncan-logo.png'`, `heroImageUrl '/images/hero.jpg'`, `city 'Afyonkarahisar'`, `heroEyebrow 'Afyonkarahisar Özel Diyaliz Merkezi'`, `heroTitle/heroText/features` bugünkü metinler, `seoDescription "Afyon Can Diyaliz'de hasta odaklı, güvenli ve konforlu hemodiyaliz hizmetleri."`, `centersIntro 'Afyonkarahisar ve çevresinde modern diyaliz merkezlerimizle hizmetinizdeyiz.'`, `phone/email/address` boşsa bugünkü layout varsayılanları (`0 272 213 30 09`, `afyoncan@gmail.com`, `Selçuklu Mah. Atatürk Cad. No: 54/A, Afyonkarahisar`), üç `Page` (bugünkü about/mission/goals metinleri HTML olarak; about görseli `/images/bina.jpg`), üç `Center` (bugünkü kartlar; ilkinin `linkUrl` null). Yalnızca boş alanları/eksik kayıtları doldurur (idempotent). `site:install` spec'teki adımlar; süper yönetici sorusu `--no-interaction` ile atlanır.

- [ ] **Step 1: Failing tests** (DB): Afyon Can satırıyla migration'ın `up()`'ı çalıştırılınca alanlar dolar, dolu alan ezilmez; farklı `siteName` ile hiçbir şey yazılmaz; iki kez çalıştırmak kayıt çoğaltmaz; `site:install --no-interaction` iki kez çalışır, hata vermez.
- [ ] **Step 2:** DB'siz kontrol: backfill'in yazacağı değerlerle (migration içindeki değer dizisi `public static function content(): array` olarak dışarı açılır) `SitePages` DB'siz render betiği çalıştırılır; ana sayfa ve layout çıktısı, `main` branch'teki bugünkü render ile metin olarak karşılaştırılır (logo yolu, hero metinleri, kartlar, telefon, e-posta, adres, "Afyonkarahisar" aynı).
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Step 2 karşılaştırması PASS; `php artisan list | grep site:install`.
- [ ] **Step 5: Commit** — `Backfill current Afyon Can content and add site:install command`

### Task 9: Uçtan uca doğrulama

- [ ] `php vendor/bin/phpunit --testsuite=Unit` PASS; `node --experimental-strip-types --no-warnings tests/js/diagram-layout.fuzz.mts` PASS; `npm run build` temiz.
- [ ] Grep (Global Constraints kapsamı): `grep -rni "afyon\|afyoncandiyaliz" backend/app backend/resources backend/routes backend/config src/app/admin src/components/admin src/lib` → yalnızca backfill migration (backend/database altında olduğu için zaten kapsam dışı) — sonuç boş.
- [ ] DB'siz render ile ana sayfa ekran görüntüsü: varsayılan renk ve `#7a1f5c` gibi farklı bir renk; kullanıcıya gönder.
- [ ] Kullanıcıya sunucu adımları: `git pull`, `php artisan migrate --force` (backfill çalışır), `npm run build` çıktısı repo'da; rol izinlerinden yeni izinlerin açılması; DB testlerinin test veritabanında çalıştırılması.
