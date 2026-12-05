<?php

namespace App\Console\Commands;

use App\Support\SetupCode;
use Illuminate\Console\Command;

class SiteSetupCode extends Command
{
    protected $signature = 'site:setup-code';

    protected $description = 'Web kurulum ekranı için tek kullanımlık kurulum kodu üretir.';

    public function handle(): int
    {
        $this->line('KOD: '.SetupCode::generate());

        return self::SUCCESS;
    }
}
