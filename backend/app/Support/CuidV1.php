<?php

namespace App\Support;

/**
 * Generates CUID v1-compatible identifiers for records that still share IDs
 * with the Prisma data model. The CUID v1 format includes a timestamp.
 */
final class CuidV1
{
    private const BASE = 36;

    private const BLOCK_SIZE = 4;

    private const BLOCK_RANGE = 1679616; // 36 ** 4

    private static int $counter = 0;

    private static ?string $fingerprint = null;

    public static function generate(): string
    {
        $timestamp = strtolower(base_convert((string) (int) floor(microtime(true) * 1000), 10, self::BASE));
        $counter = self::block(self::$counter);
        self::$counter = (self::$counter + 1) % self::BLOCK_RANGE;

        self::$fingerprint ??= self::block(random_int(0, self::BLOCK_RANGE - 1));

        return 'c'.$timestamp.$counter.self::$fingerprint.self::randomBlock().self::randomBlock();
    }

    public static function isCompatible(string $id): bool
    {
        return preg_match('/\Ac[a-z0-9]{24,29}\z/', $id) === 1;
    }

    private static function randomBlock(): string
    {
        return self::block(random_int(0, self::BLOCK_RANGE - 1));
    }

    private static function block(int $value): string
    {
        return str_pad(strtolower(base_convert((string) $value, 10, self::BASE)), self::BLOCK_SIZE, '0', STR_PAD_LEFT);
    }
}
