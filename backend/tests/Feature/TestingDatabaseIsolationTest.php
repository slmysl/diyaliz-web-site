<?php

namespace Tests\Feature;

use App\Support\TestingDatabaseGuard;
use Tests\TestCase;

class TestingDatabaseIsolationTest extends TestCase
{
    public function test_only_the_allowlisted_mysql_test_connection_is_available(): void
    {
        $this->assertSame('testing', config('app.env'));
        $this->assertSame('mysql', config('database.default'));
        $this->assertSame(TestingDatabaseGuard::ALLOWED_DATABASE, config('database.connections.mysql.database'));
        $this->assertSame(['mysql'], array_keys(config('database.connections')));
    }
}
