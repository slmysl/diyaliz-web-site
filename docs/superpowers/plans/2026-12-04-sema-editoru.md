# Şema Editörü Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kurumsal Faaliyet ve Organizasyon şemalarını admin panelinden ağaç editörüyle düzenlenebilir yapmak ve sitede SVG ağaç şeması olarak çizmek.

**Architecture:** Her şema `Diagram` tablosunda tek satır; ağacın tamamı `root` JSON alanında. Laravel admin API'si tüm ağacı okur/yazar, `DiagramValidator` doğrular. Çerçevesiz bir TS çizim modülü (`backend/resources/js/diagram/`) hem Blade site sayfalarında hem React admin editöründe aynı SVG'yi üretir.

**Tech Stack:** Laravel (PHP 8.4, MySQL, PHPUnit), Blade + Tailwind, Vite, React (admin), TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-04-sema-editoru-design.md`

## Global Constraints

- Tablo adı `Diagram`; sütunlar camelCase (`slug`, `title`, `orientation`, `root`, `updatedAt`); id `HasCuidV1`, `string('id', 30)->collation('utf8mb4_0900_bin')`; `CREATED_AT = null`.
- Slug'lar: `faaliyet` (orientation `horizontal`), `organizasyon` (orientation `vertical`).
- Düğüm: `id` `^[A-Za-z0-9_-]{1,40}$` ağaçta tekil; `label` trim sonrası boş değil, ≤ 120 karakter; `color` palet anahtarı; `dashedLinkTo` `null` veya ağaçtaki başka düğüm id'si (kendisi değil); `children` dizi. En fazla 300 düğüm, en fazla 8 derinlik (kök = 1). `title` boş değil, ≤ 120 karakter.
- Palet anahtarları (tam liste, bu sırayla): `black, navy, navy-light, blue, blue-light, brown, orange, orange-light, green, green-light, maroon, maroon-light, purple, purple-light`.
- İzinler: `diagrams.view`, `diagrams.edit`.
- Tüm kullanıcıya görünen metinler Türkçe, doğru Türkçe karakterlerle.
- Hata yanıtları mevcut biçimde: `{ "success": false, "error": "<Türkçe mesaj>" }`.
- JS test aracı eklenmez.
- Testler `backend/` içinde `php artisan test` ile koşar; yerel MySQL'deki `afyon_test_runner` kullanıcısının parolası `DB_PASSWORD` ortam değişkeniyle verilmelidir (repo'da yok). Yoksa testler "Access denied" ile düşer — bu durumda kullanıcıdan parola istenir, kod değiştirilmez.

## Review Focus

- Türkçe büyük harfli etiketler (İ, Ş, Ğ, Ü, Ö, Ç) ve `\n` içeren etiketler: kaydedilip geri okunduğunda bozulmadan dönmeli ve SVG'de doğru satırlara bölünmeli → Task 2'de round-trip testi.
- Admin bir düğümü kendi torununun altına taşımaya çalışırsa döngü oluşmamalı → Task 5'te "Taşı" hedef listesi kendisini ve torunlarını içermez; Task 1'deki validator tekil id kontrolüyle döngüyü zaten reddeder (JSON ağaçta döngü ifade edilemez).
- `dashedLinkTo` hedefi silinmiş bir düğüm olursa kaydetme 400 dönmemeli, editör bağlantıyı temizlemeli → Task 5'te silme sırasında `dashedLinkTo` temizliği.
- Veritabanında kayıt yokken site sayfaları 500 vermemeli, "Şema henüz hazırlanmadı." göstermeli → Task 4 testi.
- Mobil genişlikte (375px) geniş şema sayfayı taşırmamalı, kendi kabı içinde yatay kaymalı → Task 4/6 görsel kontrol.

---

### Task 1: Diagram modeli, migration, palet ve doğrulayıcı

**Files:**
- Create: `backend/database/migrations/2026_12_04_000001_create_diagram_table.php`
- Create: `backend/app/Models/Diagram.php`
- Create: `backend/app/Support/DiagramPalette.php`
- Create: `backend/app/Services/DiagramValidator.php`
- Test: `backend/tests/Unit/DiagramValidatorTest.php`

**Interfaces:**
- Produces: `App\Models\Diagram` (fillable `slug,title,orientation,root`; cast `root => array`; `UPDATED_AT = 'updatedAt'`). `App\Support\DiagramPalette::KEYS` (string[]). `App\Services\DiagramValidator::validate(mixed $payload): array` → normalize edilmiş `['title'=>string,'orientation'=>'horizontal'|'vertical','root'=>array]` döner (label/title trim'li); geçersizse `InvalidArgumentException` (Türkçe mesaj) fırlatır.

- [ ] **Step 1: Write the failing tests** — `DiagramValidatorTest` (PHPUnit `TestCase`, DB gerekmez):
  - `test_accepts_valid_tree_and_trims_labels`: kök `{id:'root',label:'  DİYALİZ MERKEZİ\nSKS SETİ ',color:'black',dashedLinkTo:null,children:[{id:'a',label:'ŞİRKET',color:'navy',dashedLinkTo:'root',children:[]}]}` → dönen `root.label === "DİYALİZ MERKEZİ\nSKS SETİ"`, `root.children[0].dashedLinkTo === 'root'`.
  - `test_rejects_unknown_color` (`color:'pink'`), `test_rejects_duplicate_ids`, `test_rejects_missing_dashed_target` (`dashedLinkTo:'yok'`), `test_rejects_self_dashed_link`, `test_rejects_empty_label` (`'   '`), `test_rejects_label_over_120_chars`, `test_rejects_depth_over_8` (9 seviyeli zincir), `test_rejects_more_than_300_nodes` (kök + 300 çocuk), `test_rejects_bad_orientation` (`'diagonal'`), `test_rejects_bad_id` (`'a b'`), `test_rejects_non_list_children` (`children: {"x":1}`), `test_rejects_unknown_node_keys_gracefully` — bilinmeyen anahtar (`foo`) sessizce atılır (dönen düğümde yok).
  - Hepsi `expectException(InvalidArgumentException::class)` ile (sonuncusu hariç).

- [ ] **Step 2: Run** `php artisan test --filter=DiagramValidatorTest` — Expected: FAIL (class not found).

- [ ] **Step 3: Implement** migration (spec tablosu; `root` için `json`, `slug` unique `string(40)`, `title string(120)`, `orientation string(12)`, `updatedAt dateTime(3)`), model, palette, validator. Validator iteratif/özyinelemeli tek geçişte sayar, derinliği izler, id kümesi toplar; `dashedLinkTo` kontrolü ikinci geçişte (tüm id'ler toplandıktan sonra).

- [ ] **Step 4: Run** `php artisan test --filter=DiagramValidatorTest` — Expected: PASS. Ayrıca `php artisan migrate` (yerel) hatasız.

- [ ] **Step 5: Commit** — `git commit -m "Add Diagram model, migration and tree validator"`

### Task 2: Admin API ve izinler

**Files:**
- Create: `backend/app/Http/Controllers/Api/V1/Admin/DiagramController.php`
- Modify: `backend/routes/api.php` (admin grubuna iki rota)
- Modify: `backend/app/Services/Api/AdminPermissionService.php` (`PERMISSIONS` sonuna `'diagrams.view','diagrams.edit'`)
- Modify: `src/lib/admin-permissions.ts` (`ADMIN_PERMISSIONS.diagrams = ["diagrams.view","diagrams.edit"]`)
- Modify: `src/app/admin/yoneticiler/RolePermissionsPanel.tsx` (yeni grup: başlık "Şema Yönetimi"; `diagrams.view` → "Şemaları görüntüleme", `diagrams.edit` → "Şemaları düzenleme")
- Test: `backend/tests/Feature/AdminDiagramsApiTest.php`

**Interfaces:**
- Consumes: Task 1 `Diagram`, `DiagramValidator::validate`.
- Produces: `GET /api/admin/diagrams` → `{success:true, diagrams:[{slug,title,orientation,root,updatedAt}]}` (slug sırasıyla: faaliyet, organizasyon). `PUT /api/admin/diagrams/{slug}` gövde `{title,orientation,root}` → `{success:true, diagram:{...}}`. Hatalar: 401/403 (izin, FaqController kalıbı), 403 `Geçersiz istek kaynağı.` (Origin), 404 `Şema bulunamadı.`, 400 validator mesajı.

- [ ] **Step 1: Write the failing tests** (`DatabaseTransactions`, `admin()` yardımcı AdminContentCrudApiTest'teki gibi SUPER_ADMIN; EDITOR için rol izni olmayan kullanıcı; headers `Origin: http://localhost, Host: localhost`). Her test kendi `Diagram` kaydını oluşturur:
  - `test_list_requires_auth` → 401; `test_editor_without_permission_gets_403` (GET ve PUT).
  - `test_super_admin_lists_diagrams` → `diagrams.0.slug === 'faaliyet'`.
  - `test_update_round_trips_turkish_labels` → PUT kök label `"DİYALİZ MERKEZİ\nSKS SETİ"`, çocuk `"ÇALIŞAN GÖRÜŞ ÖNERİ VE ŞİKÂYET"`; ardından GET aynı string'leri döner ve DB'deki `root` aynı.
  - `test_update_rejects_invalid_tree` → `color:'pink'` 400, DB değişmemiş.
  - `test_update_unknown_slug_404`, `test_update_rejects_foreign_origin` (`Origin: http://evil.test`) 403.

- [ ] **Step 2: Run** `php artisan test --filter=AdminDiagramsApiTest` — Expected: FAIL (404 route).

- [ ] **Step 3: Implement** controller (`index`, `update`) FaqController'daki `allowed/denied/origin/error` yardımcılarıyla aynı davranışla (yardımcıları kopyala; ortak trait'e çıkarma bu planın işi değil). Rotalar: `Route::get('/diagrams', …index)`, `Route::put('/diagrams/{slug}', …update)`. İzin listelerini ve panel etiketlerini güncelle.

- [ ] **Step 4: Run** `php artisan test --filter=AdminDiagramsApiTest` — Expected: PASS. `php artisan test` tamamı — Expected: önceki testler de PASS.

- [ ] **Step 5: Commit** — `git commit -m "Add admin diagrams API and permissions"`

### Task 3: Başlangıç içeriği seeder'ı

**Files:**
- Create: `backend/database/seeders/DiagramSeeder.php`
- Modify: `backend/database/seeders/DatabaseSeeder.php` (`$this->call(DiagramSeeder::class)`)
- Test: `backend/tests/Feature/DiagramSeederTest.php`

**Interfaces:**
- Consumes: Task 1 `Diagram`, `DiagramValidator`.
- Produces: iki kayıt — `faaliyet` (title "Kurumsal Faaliyet Şeması", horizontal) ve `organizasyon` (title "Organizasyon Şeması", vertical); içerik spec'teki "Başlangıç içeriği" bölümünün birebir karşılığı. Düğüm id'leri okunabilir sabitler (`f_root`, `f_kurumsal`, … / `o_root`, `o_sorumlu_hekim`, …). Enfeksiyon Birimi `dashedLinkTo: 'o_sorumlu_hekim'`.

- [ ] **Step 1: Write the failing tests**:
  - `test_seeds_both_diagrams_with_valid_trees` → seeder sonrası iki kayıt var; her `root` `DiagramValidator::validate`'ten geçer; faaliyet kök etiketi `"DİYALİZ MERKEZİ\nSKS SETİ"`, kökün 5 çocuğu var; organizasyonda `ENFEKSİYON BİRİMİ` düğümünün `dashedLinkTo`'su `SORUMLU HEKİM` düğümünün id'si.
  - `test_does_not_overwrite_existing` → önce `faaliyet` kaydını `title:'Özel'` ile oluştur, seeder çalıştır, title hâlâ `'Özel'`.

- [ ] **Step 2: Run** `php artisan test --filter=DiagramSeederTest` — Expected: FAIL.

- [ ] **Step 3: Implement** — ağaçları PHP dizisi olarak yaz; her kayıt için `Diagram::firstOrCreate(['slug'=>…], [...])`. Etiketlerde spec'teki düzeltmeler ("YÖNETİMİNE", "KALİTE YÖNETİMİ") ve renkler.

- [ ] **Step 4: Run** test — Expected: PASS.

- [ ] **Step 5: Commit** — `git commit -m "Seed initial activity and organization diagrams"`

### Task 4: Çizim modülü ve site sayfaları

**Files:**
- Create: `backend/resources/js/diagram/types.ts`, `palette.ts`, `layout.ts`, `render.ts`
- Create: `backend/resources/views/site/partials/diagram.blade.php`
- Modify: `backend/resources/js/app.js` (sayfadaki `[data-diagram]` kaplarını bulup çizer)
- Modify: `backend/app/Http/Controllers/Web/SiteController.php` (`activity()`, `org()`)
- Modify: `backend/resources/views/site/activity.blade.php`, `org.blade.php`
- Test: `backend/tests/Feature/DiagramPagesTest.php`

**Interfaces:**
- Consumes: Task 1 `Diagram`; palet anahtarları.
- Produces (TS, admin editörü de kullanır):
  - `types.ts`: `type DiagramColor = 'black'|…` (14 anahtar), `interface DiagramNode { id: string; label: string; color: DiagramColor; dashedLinkTo: string|null; children: DiagramNode[] }`, `type Orientation = 'horizontal'|'vertical'`, `interface DiagramData { slug: string; title: string; orientation: Orientation; root: DiagramNode }`.
  - `palette.ts`: `PALETTE: Record<DiagramColor, { fill: string; text: string; label: string }>` (label = editördeki Türkçe ad, ör. "Lacivert", "Açık lacivert"); renkler görsellerden: black `#000000`, navy `#1f3864`, navy-light `#8eaadb`, blue `#2e75b6`, blue-light `#9dc3e6`, brown `#843c0c`, orange `#c55a11`, orange-light `#f4b183`, green `#548235`, green-light `#c5e0b4`, maroon `#843c3c`, maroon-light `#e6a5a5`, purple `#403151`, purple-light `#b4a7d6`; `text` açık tonlarda `#1e293b`, koyu tonlarda `#ffffff`.
  - `layout.ts`: `layoutDiagram(root: DiagramNode, orientation: Orientation, measure: (label: string) => { w: number; h: number }): { boxes: Box[]; edges: Edge[]; width: number; height: number }` — `Box = { id, x, y, w, h, lines: string[], color }`, `Edge = { d: string; dashed: boolean }` (SVG path). Saf; DOM'a dokunmaz.
  - `render.ts`: `renderDiagram(container: HTMLElement, data: DiagramData): void` — container içeriğini SVG ile değiştirir; aynı container'a tekrar çağrılınca yeniden çizer.
- Blade partial: `@include('site.partials.diagram', ['diagram' => $diagram])` — `$diagram` null ise "Şema henüz hazırlanmadı." paragrafı.

Yerleşim kuralları (implementer'ın kendi seçemeyeceği kısım):
- Kutu metni en fazla ~220px genişlikte sarılır (`\n` zorunlu satır sonu); padding yatay 12, dikey 6; font 12px, 600 ağırlık, büyük harf korunur.
- Yatay: sütun x = derinliğe göre önceki sütunların max genişliği + 60px boşluk; yapraklar y ekseninde 8px aralıkla dizilir; ebeveyn y = ilk ve son çocuğun merkezlerinin ortası; kenar: ebeveynin sağ-orta noktasından çocuğun sol-orta noktasına düz çizgi.
- Dikey: satır y = derinliğe göre + 40px boşluk; yapraklar x ekseninde 16px aralıkla; ebeveyn x = çocukların ortası. Kenar: ebeveyn alt-ortadan yarı yola dik, çocuklar boyunca yatay, her çocuğa dik (dirsek). Organizasyon görselindeki gibi tek çocuklu zincirler aynı dikey eksende kalır.
- Kesikli bağlantı: iki kutunun birbirine bakan kenar orta noktaları arasında düz `stroke-dasharray="6 4"` çizgi.
- Çizgi rengi: kaynak (ebeveyn) kutunun `fill` rengi; dikey şemada `#000`.

- [ ] **Step 1: Write the failing tests** (`DiagramPagesTest`, `DatabaseTransactions`):
  - `test_activity_page_renders_diagram_labels` → `faaliyet` kaydı oluştur (kök "DİYALİZ MERKEZİ", çocuk "KALİTE YÖNETİMİ"); `GET /kurumsal-faaliyet-semasi` → 200, `assertSee('KALİTE YÖNETİMİ')` (sunucu tarafı `<ul>`), `assertSee('data-diagram', false)`.
  - `test_org_page_renders_diagram_labels` → aynısı `organizasyon` / `/organizasyon-semasi`.
  - `test_pages_show_placeholder_without_record` → kayıt yokken iki sayfa 200 ve `assertSee('Şema henüz hazırlanmadı.')`.
  - `test_label_html_is_escaped` → label `<script>x</script>` → yanıtta `assertDontSee('<script>x</script>', false)`.

- [ ] **Step 2: Run** `php artisan test --filter=DiagramPagesTest` — Expected: FAIL.

- [ ] **Step 3: Implement** controller (`Diagram::where('slug',…)->first()`), partial (başlık altı kap: `<div class="overflow-x-auto" data-diagram>` içinde iç içe `<ul>` + `<script type="application/json">` ile `@json` veri — `JSON_HEX_TAG` ile), TS modülleri ve `app.js` başlatıcısı (`DOMContentLoaded`'da her `[data-diagram]` için JSON'u okuyup `renderDiagram`).

- [ ] **Step 4: Run** `php artisan test --filter=DiagramPagesTest` — PASS. `npm run build` (backend/) — hatasız.

- [ ] **Step 5: Visual check** — seeder'ı yerel DB'de çalıştır (`php artisan db:seed --class=DiagramSeeder`), `php artisan serve` ile iki sayfayı tarayıcıda 1440px ve 375px genişlikte aç. Beklenen: kutular çakışmıyor, ebeveyn çocuklarının ortasında, kesikli çizgi Enfeksiyon Birimi–Sorumlu Hekim arasında, mobilde yalnızca şema kabı kayıyor. Konsolda: `[...document.querySelectorAll('[data-diagram] rect')]` dikdörtgenlerinin ikili kesişmediğini kontrol eden tek satırlık kontrol `true` döner.

- [ ] **Step 6: Commit** — `git commit -m "Render editable diagrams on activity and organization pages"` (build çıktısı `backend/public/build` dahil, mevcut commit'lerdeki gibi).

### Task 5: Admin "Şemalar" editörü

**Files:**
- Create: `src/app/admin/semalar/page.tsx` (sekmeler, kaydet/vazgeç, veri yükleme)
- Create: `src/app/admin/semalar/DiagramTreeEditor.tsx` (sol panel ağaç listesi)
- Create: `src/app/admin/semalar/tree-ops.ts` (saf ağaç işlemleri)
- Create: `src/app/admin/semalar/DiagramPreview.tsx` (`renderDiagram` sarmalayıcısı)
- Modify: `backend/resources/js/admin-entry.tsx` (`page === 'diagrams'` → `<SemalarPage />`)
- Modify: `backend/app/Http/Controllers/Web/AdminWebController.php` (`diagrams()` → `view('admin.spa', ['page' => 'diagrams'])`)
- Modify: `backend/routes/web.php` (`/admin/semalar` → `admin.diagrams`)
- Modify: `src/app/admin/AdminShell.tsx` (menüye "Şemalar", href `/admin/semalar`, ikon `Network` (lucide), "Sıkça Sorulan Sorular"dan sonra)

**Interfaces:**
- Consumes: Task 2 API; Task 4 `types.ts`, `PALETTE`, `renderDiagram` (import yolu `../../../../backend/resources/js/diagram/...` yerine vite alias'ı yoksa göreli yol; `@` = `src/` olduğu için göreli yol kullanılır).
- Produces (`tree-ops.ts`, hepsi saf ve yeni ağaç döner): `updateNode(root, id, patch: Partial<Pick<DiagramNode,'label'|'color'|'dashedLinkTo'>>)`, `addChild(root, parentId): { root; newId }` (yeni düğüm: label "YENİ KUTU", ebeveynin rengi), `removeNode(root, id)` (kök için değişmeden döner; silinen alt ağaçtaki id'lere işaret eden tüm `dashedLinkTo`'ları `null` yapar), `moveSibling(root, id, dir: -1|1)`, `reparent(root, id, newParentId)` (newParentId düğümün kendisi/torunuysa değişmeden döner, sona ekler), `descendantIds(root, id): Set<string>`, `newNodeId(): string` (`'n_' + 8 karakter base36`).

Davranış:
- Açılışta `GET /api/admin/diagrams`; sekme seçimi `faaliyet`/`organizasyon`. Başlık input'u, yön seçimi (Yatay/Dikey).
- Ağaç satırı: girinti (derinlik × 20px), etiket `<textarea rows=1>` (Enter → yeni satır, `\n` olarak saklanır), renk düğmesi → palet kutucukları (title = `PALETTE[k].label`), ↑ ↓, "Alt kutu ekle", "Taşı" (select: kendisi ve torunları hariç tüm düğümler), "Kesikli bağlantı" (select: "Yok" + kendisi hariç tüm düğümler), "Sil" (`confirm('Bu kutu ve altındaki tüm kutular silinsin mi?')`). Kökte Sil/Taşı/↑↓ yok.
- `dirty` durumu: değişiklikte true; "Kaydet" `PUT` → başarıda false ve yeşil "Şema kaydedildi." mesajı; hata → kırmızı `error` metni. "Vazgeç" son yüklenen veriye döner. `dirty` iken sekme değişiminde `confirm('Kaydedilmemiş değişiklikler var. Devam edilsin mi?')`; `beforeunload` uyarısı.
- `GET /api/admin/my-permissions` ile `diagrams.edit` yoksa (ve rol SUPER_ADMIN değilse) tüm kontroller devre dışı ve "Bu şemaları düzenleme yetkiniz yok." notu. Mevcut sayfalarda izin nasıl okunuyorsa (ör. `sss/page.tsx`) aynı yolu kullan.
- Önizleme sağ panelde, `useEffect` ile her değişiklikte `renderDiagram`.

- [ ] **Step 1: Implement** `tree-ops.ts`, ardından bileşenler, rota/menü bağlantıları.

- [ ] **Step 2: Build** — `npm run build` (backend/) hatasız; `npx tsc --noEmit -p .` (repo kökü) yeni dosyalarda hata yok.

- [ ] **Step 3: Browser check** (yerel, SUPER_ADMIN ile giriş): `/admin/semalar` açılır; faaliyet şemasına "TEST KUTU" alt kutusu ekle, rengini `green` yap, ↑ ile taşı, kaydet; `/kurumsal-faaliyet-semasi` sayfasında "TEST KUTU" görünür. Organizasyonda "SORUMLU HEKİM"i sil → onay sonrası Enfeksiyon Birimi'nin kesikli bağlantısı kalkmış ve kaydetme 200. "Taşı" listesinde bir düğümün kendi torunları yok. Kaydetmeden sekme değiştirince uyarı çıkar. Test değişikliklerini "Vazgeç"/tekrar seeder ile geri al.

- [ ] **Step 4: Commit** — `git commit -m "Add admin diagram editor page"` (build çıktısı dahil).

### Task 6: Uçtan uca doğrulama

- [ ] **Step 1:** `php artisan test` (backend/) — tamamı PASS.
- [ ] **Step 2:** `npm run build` — temiz; `git status` yalnızca beklenen dosyalar.
- [ ] **Step 3:** Mobil (375px) ve masaüstünde iki site sayfasının ekran görüntüsü; editör sayfasının ekran görüntüsü. Kullanıcıya gönderilir.
- [ ] **Step 4:** Kullanıcıya sunucu adımlarını bildir: `git pull`, `php artisan migrate`, `php artisan db:seed --class=DiagramSeeder`, rol izinlerinden `diagrams.*` açılması.
