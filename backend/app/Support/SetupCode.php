<?php

namespace App\Support;

final class SetupCode
{
    public static function exists(): bool
    {
        return self::read() !== null;
    }

    public static function generate(): string
    {
        $digits = str_pad((string) random_int(0, 99999999), 8, '0', STR_PAD_LEFT);
        $dir = dirname(self::path());
        if (! is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $fh = self::open('c+');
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
        $fh = self::open('r+');
        if ($fh === null) {
            return 'expired';
        }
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

    /** Read-only state check; never counts an attempt. @return string 'ok'|'locked'|'expired' */
    public static function status(): string
    {
        $data = self::read();
        if ($data === null || time() > $data['expiresAt']) {
            return 'expired';
        }

        return $data['attempts'] >= (int) config('install.max_attempts') ? 'locked' : 'ok';
    }

    public static function remainingAttempts(): int
    {
        $data = self::read();
        if ($data === null) {
            return 0;
        }

        return max(0, (int) config('install.max_attempts') - $data['attempts']);
    }

    /** Deletes the code file; false when something is still left at the code path. */
    public static function consume(): bool
    {
        $fh = self::open('r+');
        if ($fh !== null) {
            flock($fh, LOCK_UN);
            fclose($fh);
        }
        @unlink(self::path());
        clearstatcache(true, self::path());

        return ! file_exists(self::path());
    }

    private static function path(): string
    {
        return (string) config('install.code_path');
    }

    /** Opens the code file ('c+' creates it, 'r+' returns null when missing) and takes an exclusive lock. */
    private static function open(string $mode)
    {
        $fh = @fopen(self::path(), $mode);
        if ($fh === false) {
            if ($mode === 'r+') {
                return null;
            }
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
        $fh = @fopen(self::path(), 'r');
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
