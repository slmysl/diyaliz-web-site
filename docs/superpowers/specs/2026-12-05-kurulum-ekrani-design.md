# Web kurulum ekranı — tasarım

**Tarih:** 2026-12-05
**Durum:** Onaylandı (sohbette), yazılı spec incelemede

## Amaç

Yeni bir diyaliz şirketi için kurulum yapılırken veritabanı bilgileri, site adresi ve ilk süper yönetici terminal yerine tarayıcıdaki bir ekrandan alınsın. Terminalde yalnızca tek bir komut kalsın: `scripts/post-deploy.sh` (aaPanel'in deploy sonrası komutu olarak otomatik de çalışabilir).

### Kullanıcının kararları

- Terminalde tek komut, gerisi ekran. Bağımlılıklar (`vendor`) tarayıcıdan kurulmaz.
- Ekran tek kullanımlık **kurulum kodu** ile korunur; kodu betik terminale yazar.
- Ekran yalnızca zorunlu bilgileri sorar: veritabanı, site adresi, süper yönetici. Site adı, logo, renk, iletişim gibi her şey kurulumdan sonra admin panelden doldurulur.

### Başarı ölçütü

Boş bir aaPanel sitesinde: kodu çek → çalışma klasörünü ayarla → `post-deploy.sh` çalıştır → tarayıcıda `/kurulum` → formu doldur → `/admin/giris` ile giriş yapılabiliyor. Terminalde `.env` düzenlemek, `key:generate` veya `site:install` çalıştırmak gerekmiyor.

Kurulu siteler (Afyon Can) bu değişiklikten hiçbir şekilde etkilenmiyor.

## Kavramlar

- **Kurulum bekliyor (pending):** Sunucuda kurulum kodu dosyası (`storage/app/kurulum.json`) var. Ekranın açık olmasının ve sitenin `/kurulum`'a yönlenmesinin tek ölçütü bu dosyanın varlığıdır.
- **Kurulum gerekli mi?** Betik şu durumda kod üretir:
  - `.env` içinde `DB_USERNAME` boş (veritabanı hiç ayarlanmamış), **veya**
  - veritabanına bağlanılabiliyor ama `AdminUser` tablosu yok ya da hiç `SUPER_ADMIN` yok.
  - Veritabanı ayarlanmış ama **bağlanılamıyorsa** kod üretilmez; betik bugünkü gibi hata verip durur. (Kurulu bir sitenin veritabanı geçici olarak düştüğünde canlı sitenin kurulum ekranına yönlenmesini engeller.)

## Bileşenler

### 1. `post-deploy.sh` değişiklikleri

Mevcut sıra korunur, başına ve ortasına şu eklenir:

1. `.env` yoksa `.env.example` kopyalanır; `APP_ENV=production`, `APP_DEBUG=false`, `LOG_LEVEL=warning` yazılır. (Bugün `.env` yoksa betik hata veriyor.)
2. Bağımlılıklar ve `APP_KEY` (2026-12-05'te eklendi, değişmez).
3. `artisan site:install-status` çalıştırılır. Çıkış kodu:
   - `0` kurulu → betik bugünkü gibi devam eder (bakım modu, migrate, şemalar, önbellek, izinler, sağlık kontrolü).
   - `3` kurulum gerekli → **bekleme modu**:
     - `artisan optimize:clear` (önbellenmiş eski yapılandırma kalmasın).
     - `artisan site:setup-code` yeni kod üretir ve kodu yazdırır.
     - `.env` ve `storage`, `bootstrap/cache`, medya klasörü web kullanıcısına (`www`) verilir; `.env` web kullanıcısınca yazılabilir olur.
     - Terminale büyük harflerle `KURULUM: <APP_URL veya "https://<alan-adınız>">/kurulum  KOD: 4831-2756` yazılır.
     - Migrate, seed, önbellek ve sağlık kontrolü atlanır; betik `0` ile biter (aaPanel deploy'u başarısız saymasın).
   - `4` veritabanı ayarlı ama bağlanılamıyor → betik hata mesajıyla `1` döner.
   - Başka bir kod (uygulama başlatılamadı, ör. eski bağımlılıklar) → composer henüz çalışmadıysa çalıştırılır ve durum bir kez daha sorulur; yine 0/3/4 değilse betik "Uygulama başlatılamadı" ve artisan çıktısıyla `1` döner.
   - Kurulu sitede (`0`) kalmış kurulum kodu `artisan site:setup-code --clear` ile silinir.
4. Kurulu modda, `.env` sahibi web kullanıcısıysa betik `.env`'yi `root:www`, `640` yapar (ekranın açtığı yazma iznini geri alır). Root değilse uyarı verir.

Betik her bekleme modunda çalıştığında **yeni** kod üretir; eskisi geçersiz olur.

### 2. Artisan komutları

- `site:install-status` — Yukarıdaki "kurulum gerekli mi" kuralını uygular, bir satır açıklama yazar ve `0`/`3`/`4` döner. Bağlantı hatalarını yakalar, istisna fırlatmaz.
- `site:setup-code` — Yalnızca durum `3` iken çalışır (`--force` bu kontrolü atlar; `--clear` kod dosyasını siler). 8 haneli rastgele sayısal kod üretir (`random_int`), `XXXX-XXXX` biçiminde yazdırır, `storage/app/kurulum.json` dosyasına `{"hash": password_hash(kod), "attempts": 0, "expiresAt": şimdi+24 saat}` yazar (izin `0600`, sahibi betik tarafından `www` yapılır).

### 3. `SiteInstaller` servisi (`app/Services/SiteInstaller.php`)

`site:install` komutundaki işler buraya taşınır; komut ve ekran aynı servisi kullanır:

- `migrate(): void` — `migrate --force`
- `seedDiagrams(): void` — `DiagramSeeder`
- `ensureSettings(): bool` — `SiteSettings` `main` yoksa `SiteDefaults::settings()` ile oluşturur
- `hasSuperAdmin(): bool`
- `createSuperAdmin(string $name, string $email, string $password): AdminUser` — doğrulama kuralları komuttakiyle aynı (e-posta geçerli ve benzersiz, şifre ≥ 12 karakter)

`site:install` davranışı ve çıktısı değişmez; yalnızca servisi çağırır. Mevcut testleri geçmeye devam eder.

### 4. Kurulum kodu deposu (`app/Support/SetupCode.php`)

- `exists(): bool`, `verify(string $code): SetupCodeResult` (`ok` / `wrong` / `locked` / `expired`), `consume(): void` (dosyayı siler).
- Karşılaştırma `password_verify` ile (sabit süreli). Kod girişindeki boşluk ve `-` yok sayılır.
- Her yanlış denemede `attempts` artar; **10** yanlıştan sonra `locked`. Kilitli veya süresi dolmuş kodda ekran "Betiği tekrar çalıştırıp yeni kod alın" der.
- Dosya yolu `config('install.code_path')` ile değiştirilebilir (testler için); varsayılan `storage_path('app/kurulum.json')`.

### 5. `.env` yazıcı (`app/Support/EnvFileWriter.php`)

- `set(array $values): void` — Her anahtar için mevcut `KEY=...` satırını değiştirir, yoksa sona ekler. Diğer satırlara, yorumlara ve satır sonlarına dokunmaz.
- Değerler gerekirse çift tırnakla yazılır; `"`, `\`, `$` ve satır sonu kaçırılır. Satır sonu içeren değer reddedilir.
- Dosyaya `LOCK_EX` ile yerinde yazar (web kullanıcısının `backend/` klasöründe yeni dosya oluşturma izni olmayabilir).
- Yol `config('install.env_path')` ile değiştirilebilir; varsayılan `base_path('.env')`.

### 6. Yönlendirme ara katmanı (`app/Http/Middleware/RedirectToInstaller.php`)

- Kod dosyası **yoksa** hiçbir şey yapmaz (kurulu siteler için tek bir `is_file` maliyeti).
- Varsa: `web` grubuna `StartSession`'dan **önce** eklenir (oturum tablosu henüz olmayabilir).
  - `/kurulum` ve statik dosyalar hariç tüm web istekleri `/kurulum`'a 302 ile yönlenir.
  - `api/*` istekleri `503` JSON `{"success":false,"error":"Site kurulumu tamamlanmadı."}` döner; `/api/health` hariç.

### 7. Kurulum ekranı

- Rotalar `routes/install.php` dosyasında, **`web` grubu olmadan** (oturum, CSRF, çerez şifreleme yok) kaydedilir: `GET /kurulum`, `POST /kurulum`.
- Kod dosyası yoksa iki rota da `404` döner.
- `POST` için Origin/Referer başlığı istek yapılan host ile aynı olmalıdır (admin denetleyicilerindeki katı Origin kontrolü gibi); değilse `403`.
- Görünüm: `resources/views/install/index.blade.php`, sitenin Tailwind stiliyle tek sayfa, Türkçe. Tarafsız başlık ("Diyaliz Merkezi — Kurulum"), marka/logo yok.

**Alanlar:**

| Alan | Varsayılan | Kural |
|---|---|---|
| Kurulum kodu | — | zorunlu |
| Veritabanı sunucusu | `.env` `DB_HOST` | zorunlu, ≤ 255 |
| Port | `.env` `DB_PORT` | 1–65535 |
| Veritabanı adı | `.env` `DB_DATABASE` | zorunlu, `[A-Za-z0-9_$-]`, ≤ 64 |
| Kullanıcı | `.env` `DB_USERNAME` | zorunlu, ≤ 255 |
| Parola | boş | boş bırakılırsa `.env`'deki mevcut parola kullanılır |
| Site adresi | `https://` + isteğin host'u | geçerli `http(s)` URL, yol yok; sondaki `/` atılır |
| Ad soyad | — | zorunlu, ≤ 120 |
| E-posta | — | geçerli e-posta |
| Şifre / tekrar | — | ≥ 12 karakter, eşleşmeli |

Hata olursa form, şifre ve parola alanları dışında, girilen değerlerle yeniden gösterilir.

**`POST /kurulum` adımları (sırasıyla, ilk hatada durur):**

1. Kod doğrulama (`SetupCode::verify`). Yanlış → "Kurulum kodu hatalı (kalan deneme: N)".
2. Alan doğrulama.
3. Veritabanı bağlantı denemesi: çalışma anında `database.connections.mysql` yeni değerlerle ayarlanır, `DB::purge('mysql')`, basit sorgu. Hata → "Veritabanına bağlanılamadı: <PDO mesajının kısa, parola içermeyen hali>".
4. `.env` yazılır: `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `APP_URL`, `SESSION_SECURE_COOKIE` (`APP_URL` `https` ise `true`), `MEDIA_ROOT` (`.env`'deki değer göreliyse mutlak yola çevrilmiş hali). Yazılamazsa → "`.env` yazılamadı; betiği root olarak tekrar çalıştırın."
5. `SiteInstaller`: migrate → şemalar → site ayarları → süper yönetici. Süper yönetici zaten varsa (yarım kalmış önceki kurulum) yenisi oluşturulmaz, bu durum başarı sayfasında belirtilir. Uzun sürebileceği için `set_time_limit(300)`.
6. `SetupCode::consume()`, ardından `config:clear` ve en iyi gayretle `config:cache`, `route:cache`, `view:cache` (hatalar yok sayılır, sonraki deploy zaten önbellekler).
7. Başarı sayfası: "Kurulum tamamlandı" + `/admin/giris` bağlantısı + "Site Ayarları'ndan site adı, logo ve iletişim bilgilerini doldurun" + "Sunucuda betiği bir kez daha çalıştırın (`.env` izinleri daraltılır)".

Adım 4'ten sonra bir hata olursa `.env` yazılmış kalır, kod silinmez; ekran hatayı gösterir ve form tekrar gönderilebilir (tüm adımlar tekrar çalıştırılabilir).

## Hata durumları

- Kod dosyası yok → `/kurulum` 404, site normal çalışır.
- Kod kilitli/süresi dolmuş → ekran yalnızca "Betiği tekrar çalıştırıp yeni kod alın" mesajını gösterir.
- Veritabanı bilgisi yanlış → form hatası, hiçbir şey yazılmaz.
- `.env` yazılamıyor → form hatası, veritabanına dokunulmaz.
- Migrate yarıda kalır → hata gösterilir, kod geçerli kalır, tekrar denenebilir.

## Test

PHP (mevcut test veritabanı ve `TestingDatabaseGuard` ile):

- `SetupCodeTest`: doğru kod, yanlış kod sayacı, 10. denemede kilit, süre dolumu, `-`/boşluk toleransı, `consume`.
- `EnvFileWriterTest`: var olan anahtarı değiştirir, yoksa ekler, diğer satırlar ve yorumlar aynı kalır, özel karakter kaçırma, satır sonu reddi.
- `InstallStatusCommandTest`: boş `DB_USERNAME` → 3, süper yönetici yok → 3, var → 0.
- `InstallerHttpTest`:
  - kod dosyası yokken `GET/POST /kurulum` → 404 ve ana sayfa normal;
  - kod varken `/` → 302 `/kurulum`, `/api/settings` → 503, `/api/health` → 200;
  - yanlış Origin → 403; yanlış kod → hata ve sayaç;
  - geçerli gönderim → `.env` (geçici dosya) beklenen satırlarla yazılır, süper yönetici oluşur, kod dosyası silinir, ardından `/kurulum` → 404.
- `SiteInstallCommandTest` mevcut testleri değişmeden geçer.

Uçtan uca (elle, yerelde): boş klasör + boş veritabanı → `post-deploy.sh` kod yazar → tarayıcıda `/kurulum` → form → `/admin/giris` ile giriş.

## Kapsam dışı

- Bağımlılıkları tarayıcıdan kurmak.
- Kurulum ekranında site adı, logo, renk, iletişim bilgisi (admin panelde).
- Veritabanını ekranın kendisinin oluşturması (aaPanel oluşturur).
- Kurulu bir siteyi yeniden kurma / sıfırlama.
