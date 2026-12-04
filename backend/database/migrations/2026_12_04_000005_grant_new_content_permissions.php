<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Mevcut rollere yeni içerik izinlerini verir: site ayarlarını düzenleyebilen roller
 * Sayfa/Merkez yönetimi ve görsel yükleme izinlerini de alır.
 * Yalnızca eksik anahtarlar eklenir; açıkça false yapılmış izin asla değiştirilmez.
 */
return new class extends Migration
{
    public const NEW_KEYS = [
        'site-settings.upload',
        'pages.view', 'pages.edit', 'pages.upload',
        'centers.view', 'centers.create', 'centers.edit', 'centers.delete',
    ];

    public function up(): void
    {
        foreach (DB::table('AdminRolePermission')->select(['id', 'permissions'])->get() as $row) {
            $current = json_decode((string) $row->permissions, true);
            if (! is_array($current)) {
                continue;
            }

            $granted = self::grant($current);
            if ($granted !== $current) {
                DB::table('AdminRolePermission')->where('id', $row->id)->update([
                    'permissions' => json_encode($granted, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
                ]);
            }
        }
    }

    /**
     * Saf karar: site-settings.edit === true ise eksik yeni anahtarları true yapar.
     *
     * @param  array<string, mixed>  $permissions
     * @return array<string, mixed>
     */
    public static function grant(array $permissions): array
    {
        if (($permissions['site-settings.edit'] ?? null) !== true) {
            return $permissions;
        }

        foreach (self::NEW_KEYS as $key) {
            if (! array_key_exists($key, $permissions)) {
                $permissions[$key] = true;
            }
        }

        return $permissions;
    }

    public function down(): void
    {
        // Geri alma yok: yöneticinin sonradan yaptığı rol düzenlemeleri korunmalı.
    }
};
