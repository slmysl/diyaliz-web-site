<?php

namespace App\Support;

use RuntimeException;

final class TestingDatabaseGuard
{
    public const ALLOWED_DATABASE = 'afyon_can_diyaliz_stage3_test_20261117';

    private const ALLOWED_HOST = '127.0.0.1';

    private const ALLOWED_PORT = '3306';

    /** @var list<string> */
    private const URL_VARIABLES = [
        'DB_URL',
        'DATABASE_URL',
        'MYSQL_URL',
        'PGSQL_URL',
        'POSTGRES_URL',
        'POSTGRESQL_URL',
    ];

    /** @var list<string> */
    private const PARALLEL_VARIABLES = [
        'LARAVEL_PARALLEL_TESTING',
        'TEST_TOKEN',
        'UNIQUE_TEST_TOKEN',
        'PARATEST',
    ];

    /**
     * @param array<string, mixed> $environment
     * @param list<string> $arguments
     * @param array<string, mixed> $server
     */
    public static function assertSafeEnvironment(
        array $environment,
        bool $configCacheExists,
        array $arguments = [],
        array $server = [],
    ): void {
        self::assertNoConfigCache($configCacheExists);
        self::assertNotParallel($environment, $arguments, $server);

        foreach ([
            'APP_ENV' => 'testing',
            'DB_CONNECTION' => 'mysql',
            'DB_DATABASE' => self::ALLOWED_DATABASE,
            'DB_HOST' => self::ALLOWED_HOST,
            'DB_PORT' => self::ALLOWED_PORT,
        ] as $key => $expected) {
            self::assertEnvironmentValue($environment, $server, $key, $expected);
        }

        foreach (self::URL_VARIABLES as $key) {
            self::assertEnvironmentValue($environment, $server, $key, '');
        }

        self::assertEnvironmentValue($environment, $server, 'DB_SOCKET', '');
        self::assertEnvironmentValue($environment, $server, 'APP_CONFIG_CACHE', '');
    }

    /**
     * @param array<string, mixed> $configuration
     * @param list<string> $arguments
     * @param array<string, mixed> $server
     */
    public static function assertSafeLaravelConfiguration(
        array $configuration,
        bool $configCacheExists,
        array $arguments = [],
        array $server = [],
    ): void {
        self::assertNoConfigCache($configCacheExists);
        self::assertNotParallel([], $arguments, $server);

        if (($configuration['app']['env'] ?? null) !== 'testing') {
            self::reject('APP_ENV');
        }

        $database = $configuration['database'] ?? [];

        if (($database['default'] ?? null) !== 'mysql') {
            self::reject('DB_CONNECTION');
        }

        $connection = $database['connections']['mysql'] ?? null;

        if (! is_array($connection)
            || ($connection['driver'] ?? null) !== 'mysql'
            || ($connection['database'] ?? null) !== self::ALLOWED_DATABASE
            || (string) ($connection['host'] ?? '') !== self::ALLOWED_HOST
            || (string) ($connection['port'] ?? '') !== self::ALLOWED_PORT
            || self::isNonEmpty($connection['unix_socket'] ?? null)) {
            self::reject('effective MySQL connection');
        }

        foreach (($database['connections'] ?? []) as $configuredConnection) {
            if (is_array($configuredConnection) && self::isNonEmpty($configuredConnection['url'] ?? null)) {
                self::reject('database connection URL');
            }
        }
    }

    /** @return array<string, mixed> */
    public static function processEnvironment(): array
    {
        $keys = [
            'APP_ENV', 'DB_CONNECTION', 'DB_DATABASE', 'DB_HOST', 'DB_PORT',
            ...self::URL_VARIABLES,
            'DB_SOCKET', 'APP_CONFIG_CACHE',
            ...self::PARALLEL_VARIABLES,
        ];
        $environment = [];

        foreach ($keys as $key) {
            $value = getenv($key);

            if ($value !== false) {
                $environment[$key] = $value;
            }

            if (array_key_exists($key, $_ENV)) {
                $environment[$key] = $_ENV[$key];
            }
        }

        return $environment;
    }

    private static function assertNoConfigCache(bool $configCacheExists): void
    {
        if ($configCacheExists) {
            self::reject('config cache');
        }
    }

    /**
     * @param array<string, mixed> $environment
     * @param list<string> $arguments
     * @param array<string, mixed> $server
     */
    private static function assertNotParallel(array $environment, array $arguments, array $server): void
    {
        foreach ($arguments as $argument) {
            if ($argument === '--parallel' || str_starts_with($argument, '--parallel=')) {
                self::reject('parallel testing');
            }

            if ($argument === '--env' || str_starts_with($argument, '--env=')) {
                self::reject('environment override');
            }
        }

        foreach (self::PARALLEL_VARIABLES as $key) {
            if (self::isNonEmpty($environment[$key] ?? null) || self::isNonEmpty($server[$key] ?? null)) {
                self::reject('parallel testing');
            }
        }
    }

    /**
     * @param array<string, mixed> $environment
     * @param array<string, mixed> $server
     */
    private static function assertEnvironmentValue(array $environment, array $server, string $key, string $expected): void
    {
        $found = false;

        foreach ([$environment, $server, $_ENV, $_SERVER] as $source) {
            if (! array_key_exists($key, $source)) {
                continue;
            }

            $found = true;
            $value = (string) $source[$key];

            if ($expected === '' ? $value !== '' : $value !== $expected) {
                self::reject($key);
            }
        }

        if (! $found && $expected !== '') {
            self::reject($key);
        }
    }

    private static function isNonEmpty(mixed $value): bool
    {
        return $value !== null && (string) $value !== '';
    }

    private static function reject(string $check): never
    {
        throw new RuntimeException("Unsafe PHPUnit configuration ({$check}); tests aborted.");
    }
}
