<?php

namespace App\Console\Commands;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use App\Models\SiteSettings;
use App\Support\SiteDefaults;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class SiteInstall extends Command
{
    protected $signature = 'site:install';

    protected $description = 'Yeni merkez kurulumunu hazırlar: veritabanı, şemalar, varsayılan site ayarları ve süper yönetici.';

    public function handle(): int
    {
        $this->info('Veritabanı tabloları oluşturuluyor...');
        if ($this->call('migrate', ['--force' => true]) !== self::SUCCESS) {
            $this->error('Veritabanı güncellemesi başarısız oldu.');

            return self::FAILURE;
        }

        $this->info('Varsayılan şemalar yükleniyor...');
        if ($this->call('db:seed', ['--class' => 'DiagramSeeder', '--force' => true]) !== self::SUCCESS) {
            $this->error('Şemalar yüklenemedi.');

            return self::FAILURE;
        }

        if (SiteSettings::query()->whereKey('main')->exists()) {
            $this->line('Site ayarları zaten mevcut, değiştirilmedi.');
        } else {
            $settings = (new SiteSettings)->forceFill(['id' => 'main'] + SiteDefaults::settings());
            $settings->save();
            $this->info('Varsayılan site ayarları oluşturuldu.');
        }

        if (AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->exists()) {
            $this->line('Süper yönetici zaten mevcut.');
        } elseif ($this->input->isInteractive()) {
            if (! $this->createSuperAdmin()) {
                return self::FAILURE;
            }
        } else {
            $this->warn('Süper yönetici oluşturulmadı (etkileşimsiz mod). Oluşturmak için komutu --no-interaction olmadan tekrar çalıştırın: php artisan site:install');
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

    private function createSuperAdmin(): bool
    {
        $this->line('Süper yönetici hesabı oluşturulacak.');

        $name = null;
        for ($i = 0; $i < self::MAX_ATTEMPTS && $name === null; $i++) {
            $answer = $this->ask('Ad Soyad');
            if ($answer === null) {
                return $this->abortInput();
            }
            if (trim((string) $answer) !== '') {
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

        AdminUser::create([
            'name' => $name,
            'email' => $email,
            'passwordHash' => Hash::make($password),
            'role' => AdminRole::SUPER_ADMIN,
            'isActive' => true,
        ]);

        $this->info('Süper yönetici oluşturuldu: '.$email);

        return true;
    }
}
