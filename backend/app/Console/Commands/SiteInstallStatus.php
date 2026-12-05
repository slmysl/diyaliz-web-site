<?php

namespace App\Console\Commands;

use App\Services\SiteInstaller;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Throwable;

class SiteInstallStatus extends Command
{
    protected $signature = 'site:install-status';

    protected $description = 'Kurulum durumunu bildirir. Çıkış kodu: 0 kurulu, 3 kurulum gerekli, 1 bağlantı hatası.';

    public function handle(): int
    {
        $connection = (string) config('database.default');

        if (trim((string) config("database.connections.$connection.username")) === '') {
            return $this->needsInstall('Kurulum gerekli: veritabanı ayarlanmamış.');
        }

        try {
            DB::connection()->getPdo();
        } catch (Throwable) {
            $this->line('Veritabanına bağlanılamadı.');

            return self::FAILURE;
        }

        try {
            if (! Schema::hasTable('AdminUser') || ! app(SiteInstaller::class)->hasSuperAdmin()) {
                return $this->needsInstall('Kurulum gerekli: süper yönetici yok.');
            }
        } catch (Throwable) {
            $this->line('Veritabanına bağlanılamadı.');

            return self::FAILURE;
        }

        $this->line('Site kurulu.');

        return self::SUCCESS;
    }

    private function needsInstall(string $message): int
    {
        $this->line($message);

        return 3;
    }
}
