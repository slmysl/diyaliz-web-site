<?php

namespace App\Support;

final class SetupCode
{
    public static function exists(): bool
    {
        return is_file(self::path());
    }

    public static function generate(): string
    {
        $digits = str_pad((string) random_int(0, 99999999), 8, '0', STR_PAD_LEFT);
        $path = self::path();
        $dir = dirname($path);
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        self::write([
            'hash' => password_hash($digits, PASSWORD_DEFAULT),
            'attempts' => 0,
            'expiresAt' => time() + (int) config('install.ttl_hours') * 3600,
        ]);
        @chmod($path, 0600);

        return substr($digits, 0, 4).'-'.substr($digits, 4);
    }

    /** @return string 'ok'|'wrong'|'locked'|'expired' */
    public static function verify(string $input): string
    {
        $data = self::read();
        if ($data === null || time() > $data['expiresAt']) {
            return 'expired';
        }
        $max = (int) config('install.max_attempts');
        if ($data['attempts'] >= $max) {
            return 'locked';
        }
        $digits = preg_replace('/\D+/', '', $input) ?? '';
        if ($digits !== '' && password_verify($digits, $data['hash'])) {
            return 'ok';
        }
        $data['attempts']++;
        self::write($data);

        return $data['attempts'] >= $max ? 'locked' : 'wrong';
    }

    public static function remainingAttempts(): int
    {
        $data = self::read();
        if ($data === null) {
            return 0;
        }

        return max(0, (int) config('install.max_attempts') - $data['attempts']);
    }

    public static function consume(): void
    {
        @unlink(self::path());
    }

    private static function path(): string
    {
        return (string) config('install.code_path');
    }

    private static function read(): ?array
    {
        $raw = @file_get_contents(self::path());
        if ($raw === false) {
            return null;
        }
        $data = json_decode($raw, true);
        if (! is_array($data) || ! isset($data['hash'], $data['attempts'], $data['expiresAt'])) {
            return null;
        }

        return $data;
    }

    private static function write(array $data): void
    {
        file_put_contents(self::path(), json_encode($data), LOCK_EX);
    }
}
