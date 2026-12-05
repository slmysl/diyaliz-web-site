<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use App\Models\SiteSettings;
use App\Services\SiteInstaller;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use InvalidArgumentException;
use Tests\TestCase;

class SiteInstallerServiceTest extends TestCase
{
    use DatabaseTransactions;

    public function test_ensure_settings_creates_once(): void
    {
        SiteSettings::query()->delete();
        $installer = new SiteInstaller;

        $this->assertTrue($installer->ensureSettings());
        $this->assertFalse($installer->ensureSettings());
        $this->assertSame(1, SiteSettings::query()->count());
    }

    public function test_validate_admin_messages(): void
    {
        $installer = new SiteInstaller;
        $ok = 'uzun-bir-sifre-123';

        $this->assertSame('Ad soyad zorunludur.', $installer->validateAdmin('  ', 'a@b.com', $ok));
        $this->assertSame('Ad soyad en fazla 120 karakter olabilir.', $installer->validateAdmin(str_repeat('a', 121), 'a@b.com', $ok));
        $this->assertSame('Geçerli bir e-posta adresi girin.', $installer->validateAdmin('Ali', 'gecersiz', $ok));
        $this->assertSame('Şifre en az 12 karakter olmalıdır.', $installer->validateAdmin('Ali', 'a@b.com', 'kisa'));

        AdminUser::create([
            'name' => 'Var', 'email' => 'var@example.com', 'passwordHash' => Hash::make($ok),
            'role' => AdminRole::SUPER_ADMIN, 'isActive' => true,
        ]);
        $this->assertSame('Bu e-posta adresi zaten kayıtlı.', $installer->validateAdmin('Ali', 'var@example.com', $ok));
        $this->assertNull($installer->validateAdmin('Ali', 'yeni@example.com', $ok));
    }

    public function test_validate_admin_fields_is_db_free(): void
    {
        $installer = new SiteInstaller;
        $ok = 'uzun-bir-sifre-123';

        $this->assertSame('Ad soyad zorunludur.', $installer->validateAdminFields('  ', 'a@b.com', $ok));
        $this->assertSame('Ad soyad en fazla 120 karakter olabilir.', $installer->validateAdminFields(str_repeat('a', 121), 'a@b.com', $ok));
        $this->assertSame('Geçerli bir e-posta adresi girin.', $installer->validateAdminFields('Ali', 'gecersiz', $ok));
        $this->assertSame('Şifre en az 12 karakter olmalıdır.', $installer->validateAdminFields('Ali', 'a@b.com', 'kisa'));

        AdminUser::create([
            'name' => 'Var', 'email' => 'var2@example.com', 'passwordHash' => Hash::make($ok),
            'role' => AdminRole::SUPER_ADMIN, 'isActive' => true,
        ]);
        $this->assertNull($installer->validateAdminFields('Ali', 'var2@example.com', $ok));
    }

    public function test_create_super_admin(): void
    {
        AdminUser::query()->where('role', AdminRole::SUPER_ADMIN)->delete();
        $installer = new SiteInstaller;
        $this->assertFalse($installer->hasSuperAdmin());

        $user = $installer->createSuperAdmin(' Ali Veli ', ' ali@example.com ', 'uzun-bir-sifre-123');

        $this->assertSame('Ali Veli', $user->name);
        $this->assertSame('ali@example.com', $user->email);
        $this->assertSame(AdminRole::SUPER_ADMIN, $user->role);
        $this->assertTrue($user->isActive);
        $this->assertTrue(Hash::check('uzun-bir-sifre-123', $user->passwordHash));
        $this->assertTrue($installer->hasSuperAdmin());
    }

    public function test_create_super_admin_rejects_invalid(): void
    {
        $this->expectException(InvalidArgumentException::class);
        $this->expectExceptionMessage('Şifre en az 12 karakter olmalıdır.');

        try {
            (new SiteInstaller)->createSuperAdmin('Ali', 'kisa@example.com', 'kisa');
        } finally {
            $this->assertFalse(AdminUser::query()->where('email', 'kisa@example.com')->exists());
        }
    }
}
