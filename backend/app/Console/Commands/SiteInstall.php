<?php

namespace App\Console\Commands;

use App\Models\AdminUser;
use App\Services\SiteInstaller;
use App\Support\SetupCode;
use Illuminate\Console\Command;
use RuntimeException;

class SiteInstall extends Command
{
    protected $signature = 'site:install';

    protected $description = 'Yeni merkez kurulumunu hazırlar: veritabanı, şemalar, varsayılan site ayarları ve süper yönetici.';

    public function handle(): int
    {
        $installer = new SiteInstaller;

        try {
            $this->info('Veritabanı tabloları oluşturuluyor...');
            $installer->migrate();

            $this->info('Varsayılan şemalar yükleniyor...');
            $installer->seedDiagrams();
        } catch (RuntimeException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        if ($installer->ensureSettings()) {
            $this->info('Varsayılan site ayarları oluşturuldu.');
        } else {
            $this->line('Site ayarları zaten mevcut, değiştirilmedi.');
        }

        if ($installer->hasSuperAdmin()) {
            $this->line('Süper yönetici zaten mevcut.');
        } elseif ($this->input->isInteractive()) {
            if (! $this->createSuperAdmin($installer)) {
                return self::FAILURE;
            }
        } else {
            $this->warn('Süper yönetici oluşturulmadı (etkileşimsiz mod). Oluşturmak için komutu --no-interaction olmadan tekrar çalıştırın: php artisan site:install');
        }

        // Installed now: a leftover web-installer code would keep redirecting the site to /kurulum.
        if ($installer->hasSuperAdmin() && ! SetupCode::consume()) {
            $this->warn('Kurulum kodu dosyası silinemedi; elle silin: '.config('install.code_path'));
        }

        $this->info('Kurulum tamamlandı. /admin adresinden giriş yapıp Site Ayarları, Sayfalar ve Merkezler bölümlerini doldurun.');

        return self::SUCCESS;
    }

    private const MAX_ATTEMPTS = 5;

    private function abortInput(): bool
    {
        $this->error('Giriş alınamadı veya deneme sınırı aşıldı. Süper yönetici oluşturulmadı; komutu tekrar çalıştırın.');

        return false;
    }

    private function createSuperAdmin(SiteInstaller $installer): bool
    {
        $this->line('Süper yönetici hesabı oluşturulacak.');

        $name = null;
        for ($i = 0; $i < self::MAX_ATTEMPTS && $name === null; $i++) {
            $answer = $this->ask('Ad Soyad');
            if ($answer === null) {
                return $this->abortInput();
            }
            if (trim((string) $answer) === '') {
                continue;
            }
            $error = $installer->validateAdminName((string) $answer);
            if ($error !== null) {
                $this->error($error);
            } else {
                $name = trim((string) $answer);
            }
        }
        if ($name === null) {
            return $this->abortInput();
        }

        $email = null;
        for ($i = 0; $i < self::MAX_ATTEMPTS && $email === null; $i++) {
            $answer = $this->ask('E-posta');
            if ($answer === null) {
                return $this->abortInput();
            }
            $answer = trim((string) $answer);
            if (filter_var($answer, FILTER_VALIDATE_EMAIL) === false) {
                $this->error('Geçerli bir e-posta adresi girin.');
            } elseif (AdminUser::query()->where('email', $answer)->exists()) {
                $this->error('Bu e-posta adresi zaten kayıtlı.');
            } else {
                $email = $answer;
            }
        }
        if ($email === null) {
            return $this->abortInput();
        }

        $password = null;
        for ($i = 0; $i < self::MAX_ATTEMPTS && $password === null; $i++) {
            $first = $this->secret('Şifre (en az 12 karakter)');
            if ($first === null) {
                return $this->abortInput();
            }
            if (mb_strlen((string) $first) < 12) {
                $this->error('Şifre en az 12 karakter olmalıdır.');
                continue;
            }
            $second = $this->secret('Şifre (tekrar)');
            if ($second === null) {
                return $this->abortInput();
            }
            if ((string) $first !== (string) $second) {
                $this->error('Şifreler eşleşmiyor, tekrar deneyin.');
                continue;
            }
            $password = (string) $first;
        }
        if ($password === null) {
            return $this->abortInput();
        }

        $installer->createSuperAdmin($name, $email, $password);

        $this->info('Süper yönetici oluşturuldu: '.$email);

        return true;
    }
}
