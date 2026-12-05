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

1. Kodu sunucudaki yeni klasöre kopyalayın (`backend/` klasörünün web kökü olarak `backend/public` gösterilmelidir).
2. `backend/.env.example` dosyasını `backend/.env` olarak kopyalayıp şunları doldurun:
   - `APP_URL` (sitenin tam adresi, örn. `https://ornek-diyaliz.com`)
   - `DB_*` (yeni, boş bir MySQL veritabanı)
   - `MEDIA_ROOT` (yüklenen görsellerin klasörü; mutlak yol önerilir, örn. `/www/wwwroot/<site-klasoru>/public/uploads`)
   - `APP_KEY` boş bırakılabilir; bir sonraki adımdaki betik üretir.
3. Deploy betiğini çalıştırın: `bash scripts/post-deploy.sh`. İlk kurulumda önce bağımlılıkları kurar (`vendor` yoksa), `APP_KEY` boşsa üretir, ardından tabloları ve şemaları oluşturur. Betik kullanılmayacaksa sıra: `composer install --no-dev --optimize-autoloader`, sonra `php artisan key:generate`.
4. Kurulum komutunu çalıştırın: `php artisan site:install`
   - Tabloları oluşturur, varsayılan şemaları yükler, tarafsız site ayarlarını yazar.
   - Süper yönetici yoksa ad, e-posta ve şifre (en az 12 karakter) sorar. Etkileşimsiz çalıştırılırsa (`--no-interaction`) yönetici oluşturmaz; sonra komutu bayraksız tekrar çalıştırmanız yeterlidir. Komut tekrar çalıştırılabilir, mevcut veriyi bozmaz.
5. `/admin` adresinden giriş yapıp içeriği doldurun:
   - **Site Ayarları**: site adı, logo, ana sayfa görseli, ana renk, iletişim bilgileri.
   - **Sayfalar**: Hakkımızda, Misyon ve Vizyon, Amaç ve Hedefler.
   - **Merkezler**: şirketin merkezleri.
   - **Şemalar**: kurumsal faaliyet ve organizasyon şemaları.
   - **Rol İzinleri**: diğer yöneticilerin yetkileri.

## Mevcut Afyon Can kurulumunu güncelleme

`git pull` ardından `php artisan migrate --force` çalıştırın. Bu işlem, bugünkü Afyon Can içeriğini (logo, ana sayfa metinleri, sayfalar, merkezler, iletişim bilgileri) bir kez veritabanına işler; dolu hiçbir alanın üzerine yazmaz, site görünümü aynı kalır.

## Deploy sonrası betik (aaPanel)

Her deploy'dan (`git pull`) sonra `scripts/post-deploy.sh` çalıştırılır. Betik sırasıyla: `vendor` klasörü yoksa (ilk kurulum) bağımlılıkları kurar ve boş `APP_KEY` değerini üretir, siteyi kısa süre bakım moduna alır, `composer install --no-dev` çalıştırır, `php artisan migrate --force` ile veritabanını günceller, eksik varsayılan şemaları ekler, yapılandırma/rota/görünüm önbelleklerini yeniler, `storage`, `bootstrap/cache` ve görsel klasörünün sahibini web kullanıcısı (`www`) yapar, bakım modundan çıkar ve `/api/health` adresini kontrol eder. Tekrar çalıştırmak güvenlidir.

aaPanel'de sitenin Git/deploy ayarlarındaki "deploy sonrası komut" (post-deploy script) alanına:

```bash
bash /www/wwwroot/<site-klasoru>/scripts/post-deploy.sh
```

PHP otomatik bulunur (`/www/server/php/84`, `85` veya `83`); farklıysa başına `PHP_BIN=/www/server/php/84/bin/php` ekleyin. Diğer seçenekler (`COMPOSER_BIN`, `WEB_USER`, `SKIP_COMPOSER=1`, `SKIP_MAINTENANCE=1`) betiğin başında açıklanmıştır.
