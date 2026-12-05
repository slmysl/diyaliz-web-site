<?php

namespace App\Support;

use App\Services\SiteInstaller;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use PDOException;

/** "Does this site need the web installer?" — shared by site:install-status and site:setup-code. */
final class InstallStatus
{
    public const INSTALLED = 0;

    public const NEEDS_INSTALL = 3;

    public const DB_UNREACHABLE = 4;

    /** @return array{0: int, 1: string} exit code and a one-line Turkish explanation */
    public static function check(): array
    {
        $connection = (string) config('database.default');

        if (trim((string) config("database.connections.$connection.username")) === '') {
            return [self::NEEDS_INSTALL, 'Kurulum gerekli: veritabanı ayarlanmamış.'];
        }

        try {
            DB::connection()->getPdo();
            if (! Schema::hasTable('AdminUser') || ! app(SiteInstaller::class)->hasSuperAdmin()) {
                return [self::NEEDS_INSTALL, 'Kurulum gerekli: süper yönetici yok.'];
            }
        } catch (PDOException) {
            // Only database failures (QueryException included). Other errors mean the app itself
            // cannot run; they propagate so the command exits non-zero and the script can retry.
            return [self::DB_UNREACHABLE, 'Veritabanına bağlanılamadı.'];
        }

        return [self::INSTALLED, 'Site kurulu.'];
    }
}
