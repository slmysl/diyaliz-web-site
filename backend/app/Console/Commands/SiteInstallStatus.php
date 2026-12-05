<?php

namespace App\Console\Commands;

use App\Support\InstallStatus;
use Illuminate\Console\Command;

class SiteInstallStatus extends Command
{
    protected $signature = 'site:install-status';

    protected $description = 'Kurulum durumunu bildirir. Çıkış kodu: 0 kurulu, 3 kurulum gerekli, 4 veritabanına bağlanılamadı.';

    public function handle(): int
    {
        [$code, $message] = InstallStatus::check();
        $this->line($message);

        return $code;
    }
}
