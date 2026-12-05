# Web Kurulum Ekranı Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Yeni kurulumda veritabanı, site adresi ve ilk süper yöneticiyi tarayıcıdaki `/kurulum` ekranından almak; terminalde yalnızca `scripts/post-deploy.sh` kalsın.

**Architecture:** Betik kurulum gerektiğini `site:install-status` ile anlar, `site:setup-code` ile hash'lenmiş tek kullanımlık kod dosyası (`storage/app/kurulum.json`) yazar. Dosya varken bir ara katman siteyi `/kurulum`'a yönlendirir; ekran oturumsuz çalışır (kod = kimlik), `.env`'yi `EnvFileWriter` ile yazar ve `site:install` ile ortak `SiteInstaller` servisini çalıştırır, sonunda kodu siler.

**Tech Stack:** Laravel 13, PHP 8.4 (8.3 uyumlu), MySQL 8, Blade + Tailwind v4 (Vite, `backend/public/build` repoda), Bash.

**Spec:** `docs/superpowers/specs/2026-12-05-kurulum-ekrani-design.md`

## Global Constraints

- Tüm komutlar `backend/` içinde. Yerel PHP: `C:/php/php.exe`. Testler: `C:/php/php.exe artisan test --filter <Ad>`; test sonrası `bootstrap/cache/config.php` **bulunmamalı** (`TestingDatabaseGuard`).
- PHP 8.3 uyumu korunur (8.4'e özgü sözdizimi yok).
- Kullanıcıya görünen tüm metinler Türkçe.
- Kod dosyası yoksa davranış bugünküyle birebir aynı (kurulu siteler etkilenmez).
- Kod: 8 haneli sayısal, `XXXX-XXXX` biçiminde yazdırılır, `password_hash` ile saklanır, 24 saat geçerli, 10 yanlış denemede kilit.
- Kod dosyası: `config('install.code_path')`, varsayılan `storage_path('app/kurulum.json')`. `.env` yolu: `config('install.env_path')`, varsayılan `base_path('.env')`. Kurulum sonu önbellekleme: `config('install.cache_after_install')`, varsayılan `true` (testlerde `false`).
- Süper yönetici kuralları `site:install` ile aynı: e-posta geçerli ve benzersiz, şifre ≥ 12 karakter, `role=SUPER_ADMIN`, `isActive=true`, `passwordHash=Hash::make(...)`.
- Betik satır sonu LF (`.gitattributes` zaten `*.sh eol=lf`).

## Review Focus

1. Kurulu canlı sitede veritabanı geçici olarak erişilemezken betik çalışırsa: kod üretilmemeli, betik hata ile bitmeli, site `/kurulum`'a yönlenmemeli. (Task 4 testi: `DB_USERNAME` dolu + bağlantı hatası → çıkış 4.)
2. Testte kurulum ekranının veritabanı denemesi aynı bağlantı bilgileriyle `DB::purge` yaparsa `DatabaseTransactions` kopar ve test verisi kalıcı olur: bilgiler mevcut yapılandırmayla aynıysa purge yapılmamalı. (Task 6 testi, test sonunda oluşturulan yöneticinin geri alındığını doğrular.)
3. Parola alanı boş bırakılınca `.env`'deki mevcut parola kullanılmalı, `DB_PASSWORD=` boş yazılmamalı. (Task 6 testi.)
4. `.env` değerinde `#`, boşluk, `"` veya `$` varsa (MySQL parolaları sık içerir) satır Laravel tarafından aynı değere geri okunmalı. (Task 1 testi: yazılan dosya `Dotenv` ile parse edilip karşılaştırılır.)
5. Kurulum bittikten sonra eski kodla tekrar `POST /kurulum` → 404, yeni yönetici oluşmaz. (Task 6 testi.)

---

### Task 1: `EnvFileWriter`

**Files:**
- Create: `backend/app/Support/EnvFileWriter.php`
- Test: `backend/tests/Unit/EnvFileWriterTest.php`

**Interfaces:**
- Produces: `final class EnvFileWriter { public function __construct(private string $path) {} public function set(array $values): void; public function get(string $key): ?string; }` — `set` başarısızlıkta `RuntimeException('.env yazılamadı.')` fırlatır; satır sonu içeren değerde `InvalidArgumentException`.

- [ ] **Step 1: Write the failing tests** (geçici dosya `sys_get_temp_dir()` altında)
  - `test_replaces_existing_key_and_keeps_other_lines`: girdi `"A=1\n# yorum\nB=2\n"`, `set(['B'=>'3'])` → dosya tam olarak `"A=1\n# yorum\nB=3\n"`.
  - `test_appends_missing_key`: `"A=1\n"` + `set(['C'=>'x'])` → `"A=1\nC=x\n"`; dosya sonunda `\n` yoksa önce eklenir.
  - `test_special_values_round_trip`: değerler `'p@ss #1'`, `'a"b'`, `'c$d'`, `'e\\f'`, `''` yazılır; `Dotenv\Dotenv::parse(file_get_contents($path))` her anahtar için aynı değeri döner.
  - `test_rejects_newline`: `set(['A'=>"x\ny"])` → `InvalidArgumentException`, dosya değişmemiş.
  - `test_get_reads_unquoted_and_quoted`: `A=1`, `B="x y"` → `get('A')==='1'`, `get('B')==='x y'`, `get('Z')===null`.
  - `test_crlf_file_keeps_crlf`: `"A=1\r\nB=2\r\n"` + `set(['B'=>'3'])` → `"A=1\r\nB=3\r\n"`.

- [ ] **Step 2: Run** `C:/php/php.exe artisan test --filter EnvFileWriterTest` → FAIL (sınıf yok).

- [ ] **Step 3: Implement.** Değer `[A-Za-z0-9_./:@,+-]*` dışında karakter içeriyorsa çift tırnak, içinde `\` → `\\`, `"` → `\"`, `$` → `\$`. `get` için `Dotenv::parse` kullan. Yazma: `file_put_contents($path, $content, LOCK_EX)`; `false` dönerse `RuntimeException`. Satır eşleşmesi `^KEY=` (baştaki `export ` yok sayılmaz, desteklenmez).

- [ ] **Step 4: Run** aynı komut → PASS.

- [ ] **Step 5: Commit** `git commit -m "Add EnvFileWriter for installer"`

---

### Task 2: `SetupCode` ve `config/install.php`

**Files:**
- Create: `backend/config/install.php`, `backend/app/Support/SetupCode.php`
- Test: `backend/tests/Unit/SetupCodeTest.php` (Laravel `Tests\TestCase` kullanır, `config()` gerekir)

**Interfaces:**
- Produces:
  - `config/install.php`: `['code_path' => env('INSTALL_CODE_PATH', storage_path('app/kurulum.json')), 'env_path' => base_path('.env'), 'cache_after_install' => true, 'max_attempts' => 10, 'ttl_hours' => 24]`
  - `final class SetupCode { public static function exists(): bool; public static function generate(): string /* "4831-2756" */; public static function verify(string $input): string /* 'ok'|'wrong'|'locked'|'expired' */; public static function remainingAttempts(): int; public static function consume(): void; }`
  - Dosya JSON: `{"hash": string, "attempts": int, "expiresAt": int /* unix */}`, `chmod 0600`.

- [ ] **Step 1: Write the failing tests** (`setUp`'ta `config(['install.code_path' => tempnam(...)])` ve dosyayı sil)
  - `test_generate_returns_formatted_code_and_creates_file`: `/^\d{4}-\d{4}$/`, `exists()` true, dosyada kod düz metin olarak geçmez.
  - `test_verify_ok_ignores_dash_and_spaces`: `verify(str_replace('-', ' ', $code))` → `'ok'`.
  - `test_wrong_increments_and_locks_at_ten`: 9 kez `'wrong'`, `remainingAttempts()` 1; 10. yanlış → `'locked'`; ardından doğru kod da `'locked'`.
  - `test_expired`: dosyada `expiresAt = time()-1` → doğru kodla `'expired'`.
  - `test_generate_replaces_previous_code`: ilk kod sonradan `'wrong'`.
  - `test_consume_deletes_file`: `exists()` false; dosya yokken `verify` → `'expired'`.

- [ ] **Step 2: Run** `--filter SetupCodeTest` → FAIL.
- [ ] **Step 3: Implement.** Kod `random_int(0, 99999999)` 8 haneye sıfırla doldurulur. Doğrulama: girdi rakam dışı karakterlerden arındırılır, `password_verify`. Sayaç `max_attempts`'e ulaşınca `'locked'` (yanlış denemenin kendisi de `'locked'` döner).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Add one-time setup code store"`

---

### Task 3: `SiteInstaller` servisi, `site:install` yeniden düzenleme

**Files:**
- Create: `backend/app/Services/SiteInstaller.php`
- Modify: `backend/app/Console/Commands/SiteInstall.php`
- Test: `backend/tests/Feature/SiteInstallerServiceTest.php`; mevcut `SiteInstallCommandTest` değişmez.

**Interfaces:**
- Produces: `final class SiteInstaller { public function migrate(): void; public function seedDiagrams(): void; public function ensureSettings(): bool /* true=oluşturuldu */; public function hasSuperAdmin(): bool; public function validateAdmin(string $name, string $email, string $password): ?string /* Türkçe hata ya da null */; public function createSuperAdmin(string $name, string $email, string $password): AdminUser; }` — `migrate`/`seedDiagrams` `Artisan::call` sıfır olmayan dönerse `RuntimeException`; `createSuperAdmin` geçersiz girdide `InvalidArgumentException(validateAdmin mesajı)`.
- Hata metinleri (komuttakiyle aynı): `'Geçerli bir e-posta adresi girin.'`, `'Bu e-posta adresi zaten kayıtlı.'`, `'Şifre en az 12 karakter olmalıdır.'`, boş ad için `'Ad soyad zorunludur.'`, ad > 120 için `'Ad soyad en fazla 120 karakter olabilir.'`.

- [ ] **Step 1: Write the failing tests** (`DatabaseTransactions`)
  - `test_ensure_settings_creates_once`: `SiteSettings` silinir → `true`, ikinci çağrı `false`, kayıt sayısı 1.
  - `test_validate_admin_messages`: yukarıdaki her mesaj için bir girdi.
  - `test_create_super_admin`: rol, `isActive`, `Hash::check` doğrulanır; `hasSuperAdmin()` true.
  - `test_create_super_admin_rejects_invalid`: kısa şifre → `InvalidArgumentException`, kayıt yok.
- [ ] **Step 2: Run** `--filter SiteInstallerServiceTest` → FAIL.
- [ ] **Step 3: Implement** servisi; `SiteInstall` komutu migrate/seed/ayar/var-mı/oluştur için servisi çağırır, soru-cevap döngüsü ve çıktı metinleri aynen kalır (komut e-posta/şifre kontrolünde `validateAdmin` mesajlarını kullanabilir, metinler aynı olduğu sürece).
- [ ] **Step 4: Run** `--filter "SiteInstallerServiceTest|SiteInstallCommandTest"` → PASS.
- [ ] **Step 5: Commit** `git commit -m "Extract SiteInstaller service from site:install"`

---

### Task 4: `site:install-status` ve `site:setup-code` komutları

**Files:**
- Create: `backend/app/Console/Commands/SiteInstallStatus.php`, `backend/app/Console/Commands/SiteSetupCode.php`
- Test: `backend/tests/Feature/InstallCommandsTest.php`

**Interfaces:**
- Consumes: `SetupCode::generate()` (Task 2), `SiteInstaller::hasSuperAdmin()` (Task 3).
- Produces: `site:install-status` çıkış kodları `0` kurulu, `3` kurulum gerekli, `4` bağlantı hatası (son düzeltme turunda `1`den `4`e alındı); bir satır Türkçe açıklama. `site:setup-code` kodu yazdırır: tek satır `KOD: XXXX-XXXX`.

- [ ] **Step 1: Write the failing tests**
  - `test_status_needs_install_when_db_username_empty`: `config(['database.connections.mysql.username' => ''])` → çıkış 3, bağlantı denenmez.
  - `test_status_needs_install_without_super_admin` (`DatabaseTransactions`, süper yöneticiler silinir) → 3.
  - `test_status_installed_with_super_admin` → 0.
  - `test_status_connection_failure_returns_1`: `config(['database.connections.mysql.port' => 1])` + `DB::purge('mysql')` → 1, istisna yok; kod dosyası oluşmaz. (Test sonunda `DB::purge` ile asıl bağlantıyı geri yükle; bu test `DatabaseTransactions` kullanmaz.)
  - `test_setup_code_prints_and_writes_file`: `config(['install.code_path' => temp])`; çıktı `/KOD: \d{4}-\d{4}/` eşleşir, `SetupCode::exists()` true.
- [ ] **Step 2: Run** `--filter InstallCommandsTest` → FAIL.
- [ ] **Step 3: Implement.** Durum: kullanıcı adı boşsa 3; `DB::connection()->getPdo()` hatası → 1; `Schema::hasTable('AdminUser')` false → 3; `hasSuperAdmin()` false → 3; aksi 0.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Add site:install-status and site:setup-code commands"`

---

### Task 5: Yönlendirme ara katmanı, kurulum rotaları ve form ekranı (GET)

**Files:**
- Create: `backend/app/Http/Middleware/RedirectToInstaller.php`, `backend/routes/install.php`, `backend/app/Http/Controllers/Web/InstallController.php`, `backend/resources/views/install/index.blade.php`, `backend/resources/views/install/done.blade.php`
- Modify: `backend/bootstrap/app.php` (rota kaydı + `$middleware->web(prepend: [RedirectToInstaller::class])`; api için `$middleware->api(prepend: [...])`)
- Test: `backend/tests/Feature/InstallerHttpTest.php`

**Interfaces:**
- Consumes: `SetupCode::exists()`, `EnvFileWriter::get()`.
- Produces: `InstallController::show(Request): Response`, `InstallController::store(Request): Response` (Task 6 doldurur; bu task'ta `store` yalnızca 404/403 kapılarını içerir ve diğer durumda `501` döner). Rotalar `withRouting(then: fn () => Route::middleware([])->group(base_path('routes/install.php')))` ile `web` grubu dışında: `GET /kurulum` → `install.show`, `POST /kurulum` → `install.store`.
- Görünüm değişkenleri: `$defaults` (`dbHost`, `dbPort`, `dbDatabase`, `dbUsername`, `appUrl`, `adminName`, `adminEmail`), `$errors` (string listesi), `$blocked` (`null`|`'locked'`|`'expired'`), `$remaining` (int|null).

- [ ] **Step 1: Write the failing tests** (`setUp`: `install.code_path` ve `install.env_path` geçici dosyalar; env dosyasına `.env.example` içeriği yazılır)
  - `test_without_code_file_install_routes_404_and_home_ok`: `GET /kurulum` 404, `POST /kurulum` 404, `GET /` 200.
  - `test_with_code_redirects_web_and_blocks_api`: `SetupCode::generate()`; `GET /` → 302 `/kurulum`; `GET /hakkimizda` → 302; `GET /api/settings` → 503 JSON `error` = `'Site kurulumu tamamlanmadı.'`; `GET /api/health` → 200.
  - `test_form_shows_defaults`: `GET /kurulum` 200, yanıtta `127.0.0.1`, `3306`, `https://localhost` var; yanıt `Set-Cookie` başlığı içermez.
  - `test_post_with_foreign_origin_is_403`: `Origin: https://evil.example` → 403.
  - `test_locked_code_shows_new_code_message`: kod dosyasında `attempts=10` → `GET /kurulum` yanıtı `'Betiği tekrar çalıştırıp yeni kod alın'` içerir, form yok.
- [ ] **Step 2: Run** `--filter InstallerHttpTest` → FAIL.
- [ ] **Step 3: Implement.** Ara katman: `SetupCode::exists()` false → `$next`. True: istek yolu `kurulum` ise `$next`; `api/health` ise `$next`; `api/*` → 503 JSON; diğer → `redirect('/kurulum')`. Origin kontrolü: `Origin` yoksa `Referer`'ın host'u; ikisi de yoksa 403; host+port `$request->getHttpHost()` ile aynı olmalı. Görünüm site ile aynı `@vite(['resources/css/app.css'])` kullanır, başlık `Diyaliz Merkezi — Kurulum`, alan etiketleri spec tablosundaki gibi; parola alanının altında `Boş bırakırsanız mevcut parola kullanılır.` Site adresi varsayılanı `'https://'.$request->getHost()`.
- [ ] **Step 4: Run** → PASS; ardından tüm paket `C:/php/php.exe artisan test` → yeşil (ara katman kurulu siteleri bozmamalı).
- [ ] **Step 5: Commit** `git commit -m "Add installer redirect middleware and setup form"`

---

### Task 6: Kurulumu çalıştırma (`POST /kurulum`)

**Files:**
- Modify: `backend/app/Http/Controllers/Web/InstallController.php`
- Test: `backend/tests/Feature/InstallerHttpTest.php` (genişletilir; bu testler `DatabaseTransactions` kullanır, `install.cache_after_install=false`)

**Interfaces:**
- Consumes: `SetupCode::verify/remainingAttempts/consume`, `EnvFileWriter::set/get`, `SiteInstaller` (tümü).

- [ ] **Step 1: Write the failing tests.** Geçerli gönderim = kod + test veritabanının `config('database.connections.mysql')` değerleri + `appUrl=https://ornek-diyaliz.test` + yönetici (`Kurulum Yönetici`, benzersiz e-posta, `uzun-sifre-12345` ×2), `Origin: http://localhost`. Testten önce süper yöneticiler silinir.
  - `test_wrong_code_shows_remaining_and_writes_nothing`: yanıt 422, `'Kurulum kodu hatalı (kalan deneme: 9)'`, env dosyası değişmemiş.
  - `test_invalid_fields_rerender_without_password`: şifreler eşleşmiyor → 422, `'Şifreler eşleşmiyor.'`, yanıtta girilen e-posta var, şifre yok.
  - `test_bad_db_credentials_show_error`: kullanıcı `yok_boyle_kullanici` → 422, yanıt `'Veritabanına bağlanılamadı'` içerir ve girilen parolayı içermez; env değişmemiş; kod hâlâ geçerli.
  - `test_successful_install`: 200, yanıt `'Kurulum tamamlandı'` ve `/admin/giris` içerir; env dosyasında `APP_URL=https://ornek-diyaliz.test`, `SESSION_SECURE_COOKIE=true`, `DB_DATABASE=<test db>`, `MEDIA_ROOT` mutlak yol (`/` veya sürücü harfiyle başlar); diğer `.env.example` satırları (ör. `SESSION_COOKIE=diyaliz_admin_session`) aynı; süper yönetici var; `SetupCode::exists()` false.
  - `test_blank_password_keeps_existing`: env dosyasında `DB_PASSWORD=<test parolası>`, formda parola boş → başarı ve env'de parola aynı.
  - `test_second_post_after_success_is_404`: başarı sonrası aynı gövdeyle tekrar POST → 404, süper yönetici sayısı 1.
  - `test_existing_super_admin_is_not_duplicated`: önceden bir süper yönetici varken başarı → yanıt `'Süper yönetici zaten mevcuttu'` içerir, yeni kayıt yok.
- [ ] **Step 2: Run** `--filter InstallerHttpTest` → yeni testler FAIL.
- [ ] **Step 3: Implement** `store` sırası (spec §7): kod → alanlar → bağlantı → `.env` → servis → `consume` → önbellek → `install.done`. Bağlantı denemesi: girilen değerler mevcut `database.connections.mysql` ile (parola dahil) aynıysa yalnızca `DB::connection()->getPdo()`; farklıysa `config([...])` + `DB::purge('mysql')`. PDO hata mesajından parola ve `(Connection: ...SQL: ...)` kısmı çıkarılır, 200 karakterle sınırlanır. Alan hataları: `'Veritabanı sunucusu zorunludur.'`, `'Port 1 ile 65535 arasında olmalıdır.'`, `'Veritabanı adı geçersiz.'`, `'Veritabanı kullanıcısı zorunludur.'`, `'Site adresi geçersiz.'`, `'Şifreler eşleşmiyor.'` + `SiteInstaller::validateAdmin` mesajları. `MEDIA_ROOT`: `.env`'deki değer göreliyse `realpath`'i olmayan durumda da `base_path($değer)` normalize edilerek yazılır. Önbellek: `cache_after_install` true ise `config:clear`, ardından try/catch içinde `config:cache`, `route:cache`, `view:cache`. `set_time_limit(300)`.
- [ ] **Step 4: Run** `--filter InstallerHttpTest` → PASS; tüm paket → yeşil; `bootstrap/cache/config.php` yok.
- [ ] **Step 5: Commit** `git commit -m "Run installation from the setup form"`

---

### Task 7: Betik, README, ön yüz derlemesi ve uçtan uca deneme

**Files:**
- Modify: `scripts/post-deploy.sh`, `README.md` ("Yeni merkez kurulumu"), `backend/public/build/*` (derleme)

**Interfaces:**
- Consumes: `site:install-status` (0/3/4), `site:setup-code` (`KOD: XXXX-XXXX`).

- [ ] **Step 1: Betik** (spec §1):
  - `.env` yoksa `.env.example` kopyala, `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning` yaz (`sed -i`).
  - Bağımlılık + `APP_KEY` bloğundan sonra `artisan site:install-status` (çıkış kodu `set -e`'yi tetiklemeyecek şekilde yakalanır).
  - `3` → `optimize:clear`; `artisan site:setup-code` çıktısından kodu al; root ise `.env`, `storage`, `bootstrap/cache`, medya klasörünü `$WEB_USER`'a ver ve `.env`'yi `chmod 660`; şunu yazdır: `KURULUM: ${APP_URL%/}/kurulum` (APP_URL `http://localhost` ise `https://<alan-adınız>/kurulum`) ve `KOD: XXXX-XXXX`, ardından `exit 0` (bakım moduna hiç girilmez).
  - `1` → `fail "Veritabanına bağlanılamadı. .env içindeki DB_* bilgilerini kontrol edin."`
  - `0` → bugünkü akış; izinler bölümünde root ise ve `.env` sahibi `$WEB_USER` ise `chown root:$WEB_USER .env && chmod 640 .env`, ok mesajı `.env izinleri daraltıldı.`
  - `bash -n scripts/post-deploy.sh` → çıktı yok.
- [ ] **Step 2: README** "Yeni merkez kurulumu" adımları: kodu çek → çalışma klasörü `backend/public` → `bash scripts/post-deploy.sh` → yazdırılan adresi açıp kodu gir → formu doldur → betiği bir kez daha çalıştır → `/admin`. Elle kurulum (komutlarla) alternatif olarak kısa kalır.
- [ ] **Step 3: Ön yüz derlemesi** `backend/` içinde `npm run build` → `public/build/manifest.json` güncellenir (kurulum görünümündeki yeni Tailwind sınıfları için).
- [ ] **Step 4: Uçtan uca (yerel).** Scratchpad'e `git archive HEAD backend scripts` + çalışma ağacındaki değişiklikler; boş MySQL veritabanı `diyaliz_kurulum_e2e` (`afyon_test_runner`'a yetki gerekir — yoksa kullanıcıdan SQL'i çalıştırmasını iste); `.env` yok. `PHP_BIN=/c/php/php.exe COMPOSER_BIN=<composer.phar> bash scripts/post-deploy.sh` → `KOD:` satırı ve çıkış 0. `php -S 127.0.0.1:8790 -t public` ile sun; tarayıcıda `/` → `/kurulum`; formu doldur → "Kurulum tamamlandı"; `/admin/giris` ile giriş; `/kurulum` → 404. Betiği tekrar çalıştır → kurulu akış, sağlık kontrolü dışında hata yok. Ardından scratch klasörünü ve veritabanını sil.
- [ ] **Step 5: Tüm paket** `C:/php/php.exe artisan test` → yeşil; `node --experimental-strip-types --no-warnings tests/js/diagram-layout.fuzz.mts` → geçer.
- [ ] **Step 6: Commit** `git commit -m "Use the web installer from post-deploy.sh"`
