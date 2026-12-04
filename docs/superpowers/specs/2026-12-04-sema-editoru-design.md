# Şema Editörü — Tasarım

Tarih: 2026-12-04

## Amaç

Sitedeki **Kurumsal Faaliyet Şeması** (`/kurumsal-faaliyet-semasi`) ve **Organizasyon Şeması**
(`/organizasyon-semasi`) sayfaları şu an Blade içine sabit yazılmış birkaç kart gösteriyor. Bu
iki şema admin panelinden düzenlenebilir olmalı ve kullanıcının paylaştığı örnek görsellerdeki gibi
ağaç şeması olarak çizilmeli.

Başarı ölçütleri:

- Yetkili bir yönetici, kod değişikliği olmadan kutu ekleyebilir, silebilir, yeniden adlandırabilir,
  sırasını ve üst kutusunu değiştirebilir, rengini seçebilir.
- Kaydedilen şema sitede hemen görünür; yerleşim otomatik ve hizalıdır.
- Başlangıçta iki şema, örnek görsellerdeki içerikle dolu gelir.

## Kapsam dışı

- Serbest sürükle-bırak tuval, elle konumlandırma.
- Kutu içinde ikon, resim, link veya açıklama metni.
- Sürüm geçmişi / geri alma (kaydetmeden önceki değişiklikler "Vazgeç" ile atılabilir).
- Yeni şema türleri ekleme arayüzü (iki şema sabit; veri modeli daha fazlasına izin verir).

## Veri modeli

Yeni tablo `Diagram` (mevcut tabloların PascalCase / camelCase adlandırmasına uyar, `HasCuidV1`):

| Alan          | Tür               | Not                                          |
|---------------|-------------------|----------------------------------------------|
| `id`          | string (cuid)     |                                              |
| `slug`        | string, unique    | `faaliyet` veya `organizasyon`               |
| `title`       | string            | Sayfa başlığı                                |
| `orientation` | string            | `horizontal` (soldan sağa) / `vertical` (yukarıdan aşağı) |
| `root`        | JSON              | Kök düğüm (ağacın tamamı)                    |
| `updatedAt`   | timestamp         |                                              |

Düğüm biçimi:

```json
{
  "id": "n_ab12cd",
  "label": "KALİTE YÖNETİMİ",
  "color": "navy",
  "dashedLinkTo": null,
  "children": [ ... ]
}
```

- `id`: düğüm içinde benzersiz, 1–40 karakter `[A-Za-z0-9_-]`.
- `label`: boş olmayan, en fazla 120 karakter. Satır sonu `\n` ile iki satıra bölünebilir.
- `color`: paletteki anahtarlardan biri (aşağıda). Bilinmeyen değer reddedilir.
- `dashedLinkTo`: `null` veya aynı ağaçtaki başka bir düğümün `id`'si; kesikli yan çizgi çizer.
- Sınırlar: en fazla 300 düğüm, en fazla 8 derinlik.

Renk paleti (görsellerdeki tonlar; her renk için koyu ve açık varyant):

`black`, `navy`, `navy-light`, `blue`, `blue-light`, `brown`, `orange`, `orange-light`, `green`,
`green-light`, `maroon`, `maroon-light`, `purple`, `purple-light`.

Palet hem PHP (doğrulama) hem JS (çizim) tarafında tek bir listeden tanımlanır; JS tarafı
renk kodlarını tutar, PHP yalnızca anahtarları doğrular.

## Backend

- Model `App\Models\Diagram`, `root` alanı `array` cast.
- `App\Services\DiagramValidator`: ağacı özyinelemeli doğrular (biçim, sınırlar, tekil id,
  `dashedLinkTo` hedefinin varlığı, palet). Hata durumunda Türkçe mesajla `InvalidArgumentException`.
- Admin API (`auth:sanctum`, mevcut controller kalıbı: `allowed()` / `denied()` / `origin()`):
  - `GET  /api/admin/diagrams` → iki şemanın listesi (slug, title, orientation, root).
    İzin: `diagrams.view`.
  - `PUT  /api/admin/diagrams/{slug}` → `{ title, orientation, root }` gövdesiyle tümünü değiştirir.
    İzin: `diagrams.edit`, Origin kontrolü. Bilinmeyen slug → 404, geçersiz gövde → 400.
- İzinler: `diagrams.view`, `diagrams.edit` hem `AdminPermissionService` listesine hem
  `src/lib/admin-permissions.ts` içindeki `ADMIN_PERMISSIONS` grubuna (`diagrams`) eklenir;
  yöneticiler sayfasındaki rol izni ekranı bunları otomatik gösterir (gösterilmiyorsa etiketleri eklenir).
- Migration tabloyu oluşturur; `DiagramSeeder` iki şemayı örnek içerikle ekler
  (yalnızca kayıt yoksa — mevcut veriyi ezmez). Seeder `DatabaseSeeder`'a bağlanır ve
  sunucuda bir kez `php artisan db:seed --class=DiagramSeeder` ile çalıştırılır.

## Çizim modülü (paylaşılan)

`backend/resources/js/diagram/` altında çerçevesiz TypeScript:

- `palette.ts` — renk anahtarı → `{ fill, text }`.
- `layout.ts` — saf fonksiyon: `layout(root, orientation, measure)` → kutuların `x, y, w, h` değerleri
  ve çizgi yolları. Yatay: her derinlik bir sütun, yapraklar dikeyde art arda dizilir, ebeveyn
  çocuklarının ortasına hizalanır; bağlantılar ebeveynin sağından çocukların soluna eğik çizgi
  (örnek görseldeki gibi). Dikey: klasik organizasyon şeması; ebeveynden aşağı çizgi, çocukları
  bağlayan yatay hat, her çocuğa dik iniş. `dashedLinkTo` için iki kutu arasında kesikli yatay/dik çizgi.
- `render.ts` — `renderDiagram(container, diagram)`: SVG üretir; metin ölçümü için gizli bir
  `<text>` ile `getComputedTextLength` kullanır, uzun etiketleri sarar.

Site ve admin önizlemesi aynı `renderDiagram` fonksiyonunu kullanır.

## Sitede gösterim

- `SiteController::activity()` / `org()` ilgili `Diagram` kaydını okur, view'a geçirir.
  Kayıt yoksa bugünkü sabit içerik yerine "Şema henüz hazırlanmadı" mesajı gösterilir.
- Blade: başlık bandı aynı kalır; altında yatay kaydırılabilir bir kap (`overflow-x-auto`) ve
  `<script type="application/json">` içinde şema verisi. `app.js` içinden `renderDiagram` çağrılır.
- JS'siz durum ve SEO için aynı ağaç sunucuda iç içe `<ul>` olarak üretilir (görünür);
  JS çalışınca liste SVG ile değiştirilir.

## Admin editörü

Yeni sayfa *Şemalar* (`backend/resources/js` admin girişine ve `AdminShell` menüsüne eklenir,
`diagrams.view` izniyle görünür).

- Üstte iki sekme: Faaliyet / Organizasyon. Başlık ve yön alanları.
- Sol panel: girintili ağaç listesi. Her satırda etiket girişi, renk seçici (palet kutucukları),
  ↑ / ↓ (kardeşler arasında sıra), "Alt kutu ekle", "Taşı" (yeni üst düğüm seçimi — kendisi ve
  torunları seçilemez), "Kesikli bağlantı" (hedef seçimi veya kaldır), Sil (alt kutularıyla
  birlikte; onay sorulur). Kök silinemez.
- Sağ panel: `renderDiagram` ile canlı önizleme.
- "Kaydet" ve "Vazgeç" düğmeleri; kaydedilmemiş değişiklik varsa sekme değiştirirken ve sayfadan
  çıkarken uyarı. `diagrams.edit` izni yoksa editör salt okunur.
- Sunucu hatası, mevcut sayfalardaki gibi üstte kırmızı uyarı olarak gösterilir.

## Test

- Laravel feature testleri (`tests/Feature/AdminDiagramsApiTest.php`): oturumsuz 401, izinsiz 403,
  listeleme, geçerli kaydetme, geçersiz renk / tekrarlı id / olmayan `dashedLinkTo` / derinlik aşımı
  için 400, bilinmeyen slug 404, yanlış Origin 403; site sayfalarının şema etiketlerini içerdiği.
- `DiagramValidator` için birim testleri.
- Projede JS test aracı yok; `layout.ts` doğruluğu (kutuların çakışmaması, ebeveynin çocukların
  ortasında olması) tarayıcıda görsel kontrolle ve konsolda çalıştırılan küçük bir çakışma
  kontrolüyle doğrulanır. Yalnızca bunun için test aracı eklenmez.
- Son kontrol: iki şema masaüstü ve mobil genişlikte tarayıcıda görüntülenir, admin editöründe
  bir kutu eklenip kaydedilerek sitede görüldüğü doğrulanır.

## Başlangıç içeriği

### Kurumsal Faaliyet Şeması (yatay)

- DİYALİZ MERKEZİ\nSKS SETİ (black)
  - KURUMSAL HİZMETLER (navy)
    - KURUMSAL YAPI (blue-light) → ORGANİZASYON YAPISI, MİSYON, VİZYON VE DEĞERLER (blue-light)
    - KALİTE YÖNETİMİ (blue) → KALİTE YÖNETİM BİRİMİ, ÖZ DEĞERLENDİRME, HASTA GÜVENLİĞİ KOMİTESİ,
      ÇALIŞAN GÜVENLİĞİ KOMİTESİ, EĞİTİM KOMİTESİ, TESİS GÜVENLİĞİ KOMİTESİ (blue)
    - DOKÜMAN YÖNETİMİ (blue-light) → DIŞ KAYNAKLI DOKÜMAN, PANOLARA ASILACAK DOKÜMAN (blue-light)
    - RİSK YÖNETİMİ (blue)
    - İSTENMEYEN OLAY BİLDİRİM SİSTEMİ (blue-light)
    - ACİL DURUM VE AFET YÖNETİMİ (blue) → ACİL DURUM VE AFET YÖNETİM EKİBİ, ACİL DURUM VE AFET
      YÖNETİMİNE YÖNELİK EĞİTİM, KIRMIZI KOD (blue)
    - EĞİTİM YÖNETİMİ (blue-light) → UYUM EĞİTİMLERİ, HİZMET İÇİ EĞİTİMLER, HASTA YAKINI EĞİTİMLERİ (blue-light)
    - SOSYAL SORUMLULUK (blue)
  - HASTA VE ÇALIŞAN ODAKLI HİZMETLER (brown)
    - HASTA DENEYİMİ (orange-light) → HASTA HAKLARI, HASTA GÖRÜŞ ÖNERİ VE ŞİKÂYETLERİ,
      HASTA MEMNUNİYET ANKETLERİ, HASTA RIZASI, HASTA MAHREMİYETİ (orange-light)
    - SAĞLIKLI ÇALIŞMA YAŞAMI (orange) → İNSAN KAYNAKLARI, YILLIK HEDEFLER, SAĞLIK TARAMALARI,
      ÇALIŞMA GÜVENLİĞİ, ÇALIŞAN GÖRÜŞ ÖNERİ VE ŞİKÂYET, ÇALIŞAN MEMNUNİYET ANKETLERİ (orange)
  - SAĞLIK HİZMETLERİ (green)
    - HASTA BAKIMI (green-light)
    - İLAÇ YÖNETİMİ (green) → İLAÇ İSTEM KURALLARI, ADVERS ETKİ (green)
    - ENFEKSİYONLARIN ÖNLENMESİ (green-light) → ENFEKSİYON KONTROL KOMİTESİ, EL HİJYENİ (green-light)
    - LABORATUVAR HİZMETLERİ (green)
  - DESTEK HİZMETLERİ (maroon)
    - TESİS YÖNETİMİ (maroon-light) → BİNA TURLARI, TESİS KAYNAKLI DÜŞMELER, ÇEVRE DÜZENLENMESİ,
      TEKNİK EKİPMANLARIN GÜVENLİ KULLANIMI (maroon-light)
    - ATIK YÖNETİMİ (maroon)
    - DIŞ KAYNAKLI KULLANIM (maroon-light)
    - TIBBİ KAYIT VE ARŞİV HİZMETLERİ (maroon) → BİLGİ MAHREMİYETİ (maroon)
    - OTELCİLİK HİZMETLERİ (maroon-light) → TEMİZLİK HİZMETLERİ, MUTFAK HİZMETLERİ (maroon-light)
  - GÖSTERGE YÖNETİMİ (purple)
    - GÖSTERGELERİN İZLENMESİ (purple-light)
    - KALİTE GÖSTERGELERİ (purple) → HİZMET KALİTE GÖSTERGELERİ, KLİNİK KALİTE GÖSTERGELERİ (purple)

Not: Görseldeki "YÖNETİMNE" yazım hatası "YÖNETİMİNE" olarak düzeltilir.

### Organizasyon Şeması (dikey, tümü `navy`)

- ŞİRKET MDR.
  - MUHASEBE, İŞ YERİ HEKİMİ, İŞ GVN. UZM.
  - MESUL MÜDÜR
    - KALİTE YÖNETİMİ, İNSAN KAYNAKLARI
    - SORUMLU UZM. HEKİM
      - DİYETİSYEN, ENFEKSİYON BİRİMİ (`dashedLinkTo` → SORUMLU HEKİM)
      - SORUMLU HEKİM
        - SORUMLU HEMŞİRE
          - DİYALİZ TEKNİKERİ, DİYALİZ HEMŞİRESİ, DİYALİZ TEKNİSYENİ, YARDIMCI PERSONEL, ŞOFÖR,
            TIBBİ SEKRETER
          - DIŞ HİZMETLER
            - LABORATUVAR, SU SİSTEMİ TEK. SERVİS, HMD CİHAZI TEKNİK SERVİS, TIBBİ ATIK, GÖRÜNTÜLEME

Not: Görseldeki "KALİTE YÖNETİ" kısaltması "KALİTE YÖNETİMİ" olarak yazılır. Görselde aynı
dikey omurgada duran kutular (Mesul Müdür → Sorumlu Uzm. Hekim → Sorumlu Hekim → Sorumlu Hemşire
→ Dış Hizmetler) ağaçta ebeveyn-çocuk ilişkisiyle ifade edilir; otomatik yerleşim bunları omurga
üzerinde ortalar, yan kutular kardeş olarak yanlara dağılır. Bire bir piksel eşleşmesi hedeflenmez.
