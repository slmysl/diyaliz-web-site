This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Yeni merkez kurulumu

Her diyaliz şirketi kendi alan adı, klasörü, veritabanı ve `.env` dosyasıyla ayrı bir kurulumdur. Uygulama `backend/` klasöründeki Laravel projesidir.

1. Kodu sunucudaki yeni klasöre çekin (`git clone`/`git pull`).
2. Sitenin çalışma klasörünü (web kökü) `backend/public` olarak ayarlayın.
3. Deploy betiğini çalıştırın: `bash scripts/post-deploy.sh`. Betik `.env` yoksa `.env.example`'dan oluşturur, bağımlılıkları kurar, `APP_KEY` üretir; kurulum henüz yapılmadıysa bir adres ve kurulum kodu yazdırıp durur (bakım moduna girmez, tablo oluşturmaz).
4. Yazdırılan adresi (`https://<alan-adınız>/kurulum`) tarayıcıda açıp `KOD: XXXX-XXXX` kodunu girin.
5. Formu doldurun: veritabanı bilgileri (yeni, boş bir MySQL veritabanı), site adresi ve ilk süper yönetici (şifre en az 12 karakter). Kurulum tabloları, varsayılan şemaları ve tarafsız site ayarlarını oluşturur.
6. Betiği bir kez daha çalıştırın (önbellekler, izinler ve sağlık kontrolü için).
7. `/admin` adresinden giriş yapıp içeriği doldurun:
   - **Site Ayarları**: site adı, logo, ana sayfa görseli, ana renk, iletişim bilgileri.
   - **Sayfalar**: Hakkımızda, Misyon ve Vizyon, Amaç ve Hedefler.
   - **Merkezler**: şirketin merkezleri.
   - **Şemalar**: kurumsal faaliyet ve organizasyon şemaları.
   - **Rol İzinleri**: diğer yöneticilerin yetkileri.

Kurulum ekranı sorunları:
- Form gönderilince "İstek reddedildi" (403) görünüyorsa tarayıcı https kullanırken sunucuya http ile ulaşılıyordur. Cloudflare kullanıyorsanız SSL/TLS modunu "Full" (veya "Full (strict)") yapın ya da vekil sunucunun IP adreslerini `.env` içindeki `TRUSTED_PROXIES` değerine ekleyin.
- Kod 10 hatalı denemeden sonra kilitlenir, 24 saat sonra da geçersiz olur. Yeni kod için betiği tekrar çalıştırın.
- Yönetici paneline girişten sonra "Oturum bulunamadı" görünüyorsa `.env` içindeki `SANCTUM_STATEFUL_DOMAINS` sitenin alan adını içermiyordur. Örneğin `SANCTUM_STATEFUL_DOMAINS=ornek-diyaliz.com,www.ornek-diyaliz.com` yazıp betiği tekrar çalıştırın. Kurulum ekranı bunu 2026-12-05'ten (aa56582) beri kendisi yazar; daha eski kurulumlarda ve elle kurulumda elle ayarlanmalıdır.
- Görsel yüklerken "Görsel yüklenemedi" görünüyor ve `backend/storage/logs/laravel.log` içinde `open_basedir restriction` yazıyorsa, aaPanel PHP'yi yalnızca `backend/` klasörüyle sınırlamıştır (`backend/public/.user.ini`). `MEDIA_ROOT` değerini `backend` içine alın, örn. `MEDIA_ROOT=/www/wwwroot/<site-klasoru>/backend/storage/app/uploads`, klasörü oluşturup betiği tekrar çalıştırın. Kurulum ekranı 2026-12-07'den beri görsel klasörünü varsayılan olarak buraya yazar.

Elle kurulum (betiksiz): `backend/.env.example` dosyasını `backend/.env` olarak kopyalayıp `APP_URL`, `DB_*`, `MEDIA_ROOT` ve `SANCTUM_STATEFUL_DOMAINS` (sitenin alan adı ve www eşi) değerlerini doldurun, ardından `composer install --no-dev --optimize-autoloader`, `php artisan key:generate` ve `php artisan site:install` komutlarını çalıştırın (yönetici bilgilerini sorar; `--no-interaction` ile yönetici oluşturmaz, komut tekrar çalıştırılabilir ve mevcut veriyi bozmaz).

## Mevcut Afyon Can kurulumunu güncelleme

`git pull` ardından `php artisan migrate --force` çalıştırın. Bu işlem, bugünkü Afyon Can içeriğini (logo, ana sayfa metinleri, sayfalar, merkezler, iletişim bilgileri) bir kez veritabanına işler; dolu hiçbir alanın üzerine yazmaz, site görünümü aynı kalır.

## Deploy sonrası betik (aaPanel)

Her deploy'dan (`git pull`) sonra `scripts/post-deploy.sh` çalıştırılır. Kurulum yapılmamışsa web kurulum ekranının adresini ve kodunu yazdırıp durur; kurulu sitede sırasıyla: `vendor` klasörü yoksa (ilk kurulum) bağımlılıkları kurar ve boş `APP_KEY` değerini üretir, kalmış kurulum kodunu siler, siteyi kısa süre bakım moduna alır, `composer install --no-dev` çalıştırır, `php artisan migrate --force` ile veritabanını günceller, eksik varsayılan şemaları ekler, yapılandırma/rota/görünüm önbelleklerini yeniler, `storage`, `bootstrap/cache` ve görsel klasörünün sahibini web kullanıcısı (`www`) yapar, bakım modundan çıkar ve `/api/health` adresini kontrol eder. Tekrar çalıştırmak güvenlidir.

aaPanel'de sitenin Git/deploy ayarlarındaki "deploy sonrası komut" (post-deploy script) alanına:

```bash
bash /www/wwwroot/<site-klasoru>/scripts/post-deploy.sh
```

PHP otomatik bulunur (`/www/server/php/84`, `85` veya `83`); farklıysa başına `PHP_BIN=/www/server/php/84/bin/php` ekleyin. Diğer seçenekler (`COMPOSER_BIN`, `WEB_USER`, `SKIP_COMPOSER=1`, `SKIP_MAINTENANCE=1`) betiğin başında açıklanmıştır.
