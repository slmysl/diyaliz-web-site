<?php

namespace Tests\Unit;

use App\Support\TestingDatabaseGuard;
use PHPUnit\Framework\TestCase;
use RuntimeException;

class TestingDatabaseGuardTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $this->assertTrue(
            class_exists(TestingDatabaseGuard::class),
            'The fail-closed testing database guard has not been implemented.'
        );
    }

    public function test_it_accepts_only_the_approved_testing_environment(): void
    {
        TestingDatabaseGuard::assertSafeEnvironment($this->safeEnvironment(), false, [], []);
        TestingDatabaseGuard::assertSafeEnvironment(
            array_diff_key($this->safeEnvironment(), ['APP_CONFIG_CACHE' => true]),
            false,
            [],
            [],
        );

        $this->assertTrue(true);
    }

    public function test_it_rejects_non_testing_application_environment(): void
    {
        $this->assertEnvironmentRejected(['APP_ENV' => 'local']);
    }

    public function test_it_rejects_postgresql_as_the_selected_connection(): void
    {
        $this->assertEnvironmentRejected(['DB_CONNECTION' => 'pgsql']);
    }

    public function test_it_rejects_an_unapproved_database_name(): void
    {
        $this->assertEnvironmentRejected(['DB_DATABASE' => 'afyon_can_diyaliz']);
    }

    public function test_it_rejects_unapproved_host_port_and_socket_overrides(): void
    {
        $this->assertEnvironmentRejected(['DB_HOST' => 'localhost']);
        $this->assertEnvironmentRejected(['DB_PORT' => '5432']);
        $this->assertEnvironmentRejected(['DB_SOCKET' => 'alternate.sock']);
    }

    public function test_it_rejects_database_connection_urls(): void
    {
        foreach ([
            'DB_URL', 'DATABASE_URL', 'MYSQL_URL', 'PGSQL_URL',
            'POSTGRES_URL', 'POSTGRESQL_URL', 'APP_CONFIG_CACHE',
        ] as $key) {
            $this->assertEnvironmentRejected([$key => 'configured-but-never-displayed']);
        }

        $this->assertEnvironmentRejected(['APP_CONFIG_CACHE' => ' ']);
    }

    public function test_it_rejects_config_cache_and_parallel_execution(): void
    {
        try {
            TestingDatabaseGuard::assertSafeEnvironment($this->safeEnvironment(), true, [], []);
            $this->fail('A cached Laravel configuration must be rejected.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('config cache', $exception->getMessage());
        }

        foreach ([['--parallel'], []] as $arguments) {
            $server = $arguments === [] ? ['TEST_TOKEN' => '1'] : [];

            try {
                TestingDatabaseGuard::assertSafeEnvironment($this->safeEnvironment(), false, $arguments, $server);
                $this->fail('Parallel testing must be rejected.');
            } catch (RuntimeException $exception) {
                $this->assertStringContainsString('parallel', strtolower($exception->getMessage()));
            }
        }
    }

    public function test_it_rejects_unsafe_effective_laravel_database_configuration(): void
    {
        $safe = [
            'app' => ['env' => 'testing'],
            'database' => [
                'default' => 'mysql',
                'connections' => [
                    'mysql' => [
                        'driver' => 'mysql',
                        'database' => TestingDatabaseGuard::ALLOWED_DATABASE,
                        'host' => '127.0.0.1',
                        'port' => '3306',
                        'unix_socket' => '',
                        'url' => null,
                    ],
                ],
            ],
        ];

        TestingDatabaseGuard::assertSafeLaravelConfiguration($safe, false, [], []);

        $unsafeConfigurations = [
            array_replace_recursive($safe, ['app' => ['env' => 'local']]),
            array_replace_recursive($safe, ['database' => ['default' => 'pgsql']]),
            array_replace_recursive($safe, ['database' => ['connections' => ['mysql' => ['database' => 'afyon_can_diyaliz']]]]),
            array_replace_recursive($safe, ['database' => ['connections' => ['mysql' => ['url' => 'configured-but-never-displayed']]]]),
            array_replace_recursive($safe, ['database' => ['connections' => ['mysql' => ['unix_socket' => 'alternate.sock']]]]),
        ];

        foreach ($unsafeConfigurations as $configuration) {
            try {
                TestingDatabaseGuard::assertSafeLaravelConfiguration($configuration, false, [], []);
                $this->fail('An unsafe Laravel database configuration must be rejected.');
            } catch (RuntimeException $exception) {
                $this->assertStringContainsString('Unsafe PHPUnit configuration', $exception->getMessage());
                $this->assertStringNotContainsString('configured-but-never-displayed', $exception->getMessage());
            }
        }
    }

    /** @return array<string, string> */
    private function safeEnvironment(): array
    {
        return [
            'APP_ENV' => 'testing',
            'DB_CONNECTION' => 'mysql',
            'DB_DATABASE' => TestingDatabaseGuard::ALLOWED_DATABASE,
            'DB_HOST' => '127.0.0.1',
            'DB_PORT' => '3306',
            'DB_URL' => '',
            'DATABASE_URL' => '',
            'MYSQL_URL' => '',
            'PGSQL_URL' => '',
            'POSTGRES_URL' => '',
            'POSTGRESQL_URL' => '',
            'DB_SOCKET' => '',
            'APP_CONFIG_CACHE' => '',
        ];
    }

    /** @param array<string, string> $overrides */
    private function assertEnvironmentRejected(array $overrides): void
    {
        try {
            TestingDatabaseGuard::assertSafeEnvironment(
                array_replace($this->safeEnvironment(), $overrides),
                false,
                [],
                [],
            );
            $this->fail('Unsafe environment settings must be rejected.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('Unsafe PHPUnit configuration', $exception->getMessage());
            $this->assertStringNotContainsString('configured-but-never-displayed', $exception->getMessage());
        }
    }
}
