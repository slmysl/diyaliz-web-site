<?php

namespace App\Console\Commands;

use App\Support\InstallStatus;
use App\Support\SetupCode;
use Illuminate\Console\Command;

class SiteSetupCode extends Command
{
    protected $signature = 'site:setup-code
        {--force : Site kurulu görünse bile kod üret}
        {--clear : Kurulum kodu dosyasını sil}';

    protected $description = 'Web kurulum ekranı için tek kullanımlık kurulum kodu üretir (yalnızca kurulum gerekiyorsa).';

    public function handle(): int
    {
        if ($this->option('clear')) {
            if (! SetupCode::consume()) {
                $this->error('Kurulum kodu dosyası silinemedi: '.config('install.code_path'));

                return self::FAILURE;
            }
            $this->line('Kurulum kodu dosyası yok.');

            return self::SUCCESS;
        }

        if (! $this->option('force')) {
            [$status, $message] = InstallStatus::check();
            if ($status !== InstallStatus::NEEDS_INSTALL) {
                $this->error($message.' Kurulum kodu üretilmedi (gerekirse --force kullanın).');

                return self::FAILURE;
            }
        }

        $this->line('KOD: '.SetupCode::generate());

        return self::SUCCESS;
    }
}
