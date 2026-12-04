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
            $this->createSuperAdmin();
        } else {
            $this->warn('Süper yönetici oluşturulmadı (etkileşimsiz mod). Oluşturmak için komutu --no-interaction olmadan tekrar çalıştırın: php artisan site:install');
        }

        $this->info('Kurulum tamamlandı. /admin adresinden giriş yapıp Site Ayarları, Sayfalar ve Merkezler bölümlerini doldurun.');

        return self::SUCCESS;
    }

    private function createSuperAdmin(): void
    {
        $this->line('Süper yönetici hesabı oluşturulacak.');

        $name = '';
        while (trim($name) === '') {
            $name = (string) $this->ask('Ad Soyad');
        }

        $email = '';
        while (filter_var($email, FILTER_VALIDATE_EMAIL) === false || AdminUser::query()->where('email', $email)->exists()) {
            $email = trim((string) $this->ask('E-posta'));
            if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
                $this->error('Geçerli bir e-posta adresi girin.');
            } elseif (AdminUser::query()->where('email', $email)->exists()) {
                $this->error('Bu e-posta adresi zaten kayıtlı.');
            }
        }

        while (true) {
            $password = (string) $this->secret('Şifre (en az 12 karakter)');
            if (mb_strlen($password) < 12) {
                $this->error('Şifre en az 12 karakter olmalıdır.');
                continue;
            }
            if ($password !== (string) $this->secret('Şifre (tekrar)')) {
                $this->error('Şifreler eşleşmiyor, tekrar deneyin.');
                continue;
            }
            break;
        }

        AdminUser::create([
            'name' => trim($name),
            'email' => $email,
            'passwordHash' => Hash::make($password),
            'role' => AdminRole::SUPER_ADMIN,
            'isActive' => true,
        ]);

        $this->info('Süper yönetici oluşturuldu: '.$email);
    }
}
