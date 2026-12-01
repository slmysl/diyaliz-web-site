<?php

require __DIR__.'/../vendor/autoload.php';

use App\Support\TestingDatabaseGuard;

TestingDatabaseGuard::assertSafeEnvironment(
    TestingDatabaseGuard::processEnvironment(),
    is_file(dirname(__DIR__).'/bootstrap/cache/config.php'),
    $_SERVER['argv'] ?? [],
    $_SERVER,
);
