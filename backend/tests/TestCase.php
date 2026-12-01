<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use App\Support\TestingDatabaseGuard;

abstract class TestCase extends BaseTestCase
{
    /**
     * Validate the active connection before database testing traits start.
     *
     * @return array<class-string, int>
     */
    protected function setUpTraits()
    {
        $configuration = $this->app['config']->all();

        TestingDatabaseGuard::assertSafeLaravelConfiguration(
            $configuration,
            $this->app->configurationIsCached(),
            $_SERVER['argv'] ?? [],
            $_SERVER,
        );

        $mysql = $configuration['database']['connections']['mysql'];

        $this->app['config']->set('database.default', 'mysql');
        $this->app['config']->set('database.connections', ['mysql' => $mysql]);

        return parent::setUpTraits();
    }
}
