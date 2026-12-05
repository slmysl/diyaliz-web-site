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
        $dir = dirname(self::path());
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $fh = self::open();
        @chmod(self::path(), 0600);
        self::store($fh, [
            'hash' => password_hash($digits, PASSWORD_DEFAULT),
            'attempts' => 0,
            'expiresAt' => time() + (int) config('install.ttl_hours') * 3600,
        ]);
        flock($fh, LOCK_UN);
        fclose($fh);

        return substr($digits, 0, 4).'-'.substr($digits, 4);
    }

    /** @return string 'ok'|'wrong'|'locked'|'expired' */
    public static function verify(string $input): string
    {
        if (! is_file(self::path())) {
            return 'expired';
        }
        $fh = self::open();
        try {
            $data = self::load($fh);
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
            self::store($fh, $data);

            return $data['attempts'] >= $max ? 'locked' : 'wrong';
        } finally {
            flock($fh, LOCK_UN);
            fclose($fh);
        }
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
        if (is_file(self::path())) {
            $fh = self::open();
            flock($fh, LOCK_UN);
            fclose($fh);
        }
        @unlink(self::path());
    }

    private static function path(): string
    {
        return (string) config('install.code_path');
    }

    /** Opens the code file (creating it) and takes an exclusive lock. */
    private static function open()
    {
        $fh = fopen(self::path(), 'c+');
        if ($fh === false) {
            throw new \RuntimeException('Kurulum kodu dosyası açılamadı.');
        }
        flock($fh, LOCK_EX);

        return $fh;
    }

    private static function read(): ?array
    {
        if (! is_file(self::path())) {
            return null;
        }
        $fh = fopen(self::path(), 'r');
        if ($fh === false) {
            return null;
        }
        flock($fh, LOCK_SH);
        $data = self::load($fh);
        flock($fh, LOCK_UN);
        fclose($fh);

        return $data;
    }

    private static function load($fh): ?array
    {
        rewind($fh);
        $data = json_decode((string) stream_get_contents($fh), true);
        if (! is_array($data) || ! isset($data['hash'], $data['attempts'], $data['expiresAt'])) {
            return null;
        }
        $data['attempts'] = (int) $data['attempts'];
        $data['expiresAt'] = (int) $data['expiresAt'];

        return $data;
    }

    private static function store($fh, array $data): void
    {
        ftruncate($fh, 0);
        rewind($fh);
        fwrite($fh, json_encode($data));
        fflush($fh);
    }
}
