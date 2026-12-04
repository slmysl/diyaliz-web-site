<?php

namespace Tests\Feature;

use App\Models\SiteSettings;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class SiteInstallCommandTest extends TestCase
{
    use DatabaseTransactions;

    public function test_runs_twice_non_interactively_without_error(): void
    {
        SiteSettings::query()->delete();

        $this->artisan('site:install', ['--no-interaction' => true])->assertExitCode(0);
        $this->assertNotNull(SiteSettings::find('main'));

        $this->artisan('site:install', ['--no-interaction' => true])->assertExitCode(0);
        $this->assertSame(1, SiteSettings::query()->count());
    }
}
