<?php

namespace App\Services;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use App\Models\SiteSettings;
use App\Support\SiteDefaults;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use InvalidArgumentException;
use RuntimeException;

class SiteInstaller
{
    public function migrate(): void
    {
        if (Artisan::call('migrate', ['--force' => true]) !== 0) {
            throw new RuntimeException('Veritabanı güncellemesi başarısız oldu.');
        }
    }

    public function seedDiagrams(): void
    {
        if (Artisan::call('db:seed', ['--class' => 'DiagramSeeder', '--force' => true]) !== 0) {
            throw new RuntimeException('Şemalar yüklenemedi.');
        }
    }

    /** @return bool true when the settings row was created */
    public function ensureSettings(): bool
    {
        if (SiteSettings::query()->whereKey('main')->exists()) {
            return false;
        }

        (new SiteSettings)->forceFill(['id' => 'main'] + SiteDefaults::settings())->save();

        return true;
    }

    public function hasSuperAdmin(): bool
    {
        return AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->exists();
    }

    public function validateAdminName(string $name): ?string
    {
        $name = trim($name);
        if ($name === '') {
            return 'Ad soyad zorunludur.';
        }
        if (mb_strlen($name) > 120) {
            return 'Ad soyad en fazla 120 karakter olabilir.';
        }

        return null;
    }

    /** Checks that do not touch the database (usable before it is configured). */
    public function validateAdminFields(string $name, string $email, string $password): ?string
    {
        $email = trim($email);

        $nameError = $this->validateAdminName($name);
        if ($nameError !== null) {
            return $nameError;
        }
        if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            return 'Geçerli bir e-posta adresi girin.';
        }
        if (mb_strlen($password) < 12) {
            return 'Şifre en az 12 karakter olmalıdır.';
        }

        return null;
    }

    public function validateAdmin(string $name, string $email, string $password): ?string
    {
        $error = $this->validateAdminFields($name, $email, $password);
        if ($error !== null) {
            return $error;
        }
        if (AdminUser::query()->where('email', trim($email))->exists()) {
            return 'Bu e-posta adresi zaten kayıtlı.';
        }

        return null;
    }

    public function createSuperAdmin(string $name, string $email, string $password): AdminUser
    {
        $error = $this->validateAdmin($name, $email, $password);
        if ($error !== null) {
            throw new InvalidArgumentException($error);
        }

        return AdminUser::create([
            'name' => trim($name),
            'email' => trim($email),
            'passwordHash' => Hash::make($password),
            'role' => AdminRole::SUPER_ADMIN,
            'isActive' => true,
        ]);
    }
}
