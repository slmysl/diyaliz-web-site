<?php

namespace Tests\Feature;

use App\Support\SiteDefaults;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class DomainMigrationTest extends TestCase
{
    private const DOMAIN_TABLES = [
        'AdminRolePermission',
        'AdminUser',
        'Appointment',
        'AppointmentActionLog',
        'Doctor',
        'BlogPost',
        'GalleryImage',
        'FAQ',
        'SiteSettings',
    ];

    public function test_domain_tables_and_source_columns_are_created(): void
    {
        foreach (self::DOMAIN_TABLES as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing table {$table}");
            $this->assertTrue(Schema::hasColumn($table, 'id'), "Missing {$table}.id");
        }

        $expectedColumns = [
            'AdminRolePermission' => ['role', 'permissions', 'updatedAt'],
            'AdminUser' => ['name', 'email', 'passwordHash', 'role', 'isActive', 'lastLoginAt', 'createdAt', 'updatedAt'],
            'Appointment' => ['fullName', 'phone', 'email', 'preferredDate', 'preferredTime', 'message', 'status', 'archivedAt', 'adminNote', 'createdAt', 'updatedAt'],
            'AppointmentActionLog' => ['appointmentId', 'adminUserId', 'action', 'details', 'createdAt'],
            'Doctor' => ['name', 'title', 'specialty', 'bio', 'imageUrl', 'sortOrder', 'isPublished', 'createdAt', 'updatedAt'],
            'BlogPost' => ['title', 'slug', 'excerpt', 'content', 'coverImage', 'status', 'publishedAt', 'createdAt', 'updatedAt', 'metaDescription'],
            'GalleryImage' => ['title', 'description', 'imageUrl', 'altText', 'sortOrder', 'isPublished', 'createdAt', 'updatedAt'],
            'FAQ' => ['question', 'answer', 'sortOrder', 'isPublished', 'createdAt', 'updatedAt'],
            'SiteSettings' => ['siteName', 'phone', 'email', 'address', 'mapUrl', 'workingHours', 'updatedAt'],
        ];

        foreach ($expectedColumns as $table => $columns) {
            $this->assertTrue(Schema::hasColumns($table, $columns), "Missing source columns in {$table}");
        }
    }

    public function test_migrations_preserve_required_defaults_unique_indexes_and_foreign_keys(): void
    {
        $this->assertTrue(collect(Schema::getIndexes('AdminUser'))->contains(fn (array $index): bool => $index['name'] === 'adminuser_email_unique' && $index['unique']));
        $this->assertTrue(collect(Schema::getIndexes('BlogPost'))->contains(fn (array $index): bool => $index['name'] === 'blogpost_slug_unique' && $index['unique']));
        $this->assertTrue(collect(Schema::getIndexes('AdminRolePermission'))->contains(fn (array $index): bool => $index['name'] === 'adminrolepermission_role_unique' && $index['unique']));

        $foreignKeys = collect(Schema::getForeignKeys('AppointmentActionLog'));
        $appointmentForeignKey = $foreignKeys->firstWhere('columns', ['appointmentId']);
        $adminForeignKey = $foreignKeys->firstWhere('columns', ['adminUserId']);

        $this->assertSame('appointment', strtolower($appointmentForeignKey['foreign_table'] ?? ''));
        $this->assertSame('SET NULL', strtoupper($appointmentForeignKey['on_delete'] ?? ''));
        $this->assertSame('adminuser', strtolower($adminForeignKey['foreign_table'] ?? ''));
        $this->assertSame('SET NULL', strtoupper($adminForeignKey['on_delete'] ?? ''));

        $defaults = collect(DB::select(
            'SELECT TABLE_NAME, COLUMN_NAME, COLUMN_DEFAULT FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND ((LOWER(TABLE_NAME) = ? AND LOWER(COLUMN_NAME) IN (?, ?)) OR (LOWER(TABLE_NAME) = ? AND LOWER(COLUMN_NAME) = ?))',
            ['sitesettings', 'id', 'sitename', 'adminuser', 'isactive'],
        ))->keyBy(fn (object $column): string => strtolower($column->TABLE_NAME.'.'.$column->COLUMN_NAME));

        $this->assertSame('main', $defaults->get('sitesettings.id')->COLUMN_DEFAULT);
        $this->assertSame(SiteDefaults::settings()['siteName'], $defaults->get('sitesettings.sitename')->COLUMN_DEFAULT);
        $this->assertSame('1', (string) $defaults->get('adminuser.isactive')->COLUMN_DEFAULT);
    }

    public function test_string_keys_json_and_datetime_precision_match_the_migration_contract(): void
    {
        $this->assertSame('varchar', strtolower(Schema::getColumnType('AdminUser', 'id')));
        $this->assertSame('json', strtolower(Schema::getColumnType('AdminRolePermission', 'permissions')));
        $this->assertSame('date', strtolower(Schema::getColumnType('Appointment', 'preferredDate')));
        $this->assertSame('datetime', strtolower(Schema::getColumnType('AdminUser', 'createdAt')));

        $precision = DB::selectOne(
            'SELECT DATETIME_PRECISION AS precision_value FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?',
            ['AdminUser', 'createdAt'],
        );

        $this->assertSame(3, (int) $precision->precision_value);

        $collations = collect(Schema::getColumns('AdminUser'))->keyBy('name');
        $auditColumns = collect(Schema::getColumns('AppointmentActionLog'))->keyBy('name');

        $this->assertSame('utf8mb4_0900_bin', $collations->get('id')['collation']);
        $this->assertSame('utf8mb4_0900_bin', $collations->get('email')['collation']);
        $this->assertSame('utf8mb4_0900_bin', $auditColumns->get('adminUserId')['collation']);
    }

    public function test_session_user_id_uses_the_cuid_string_contract(): void
    {
        $this->assertSame('varchar', strtolower(Schema::getColumnType('sessions', 'user_id')));
        $sessionUserId = collect(Schema::getColumns('sessions'))->firstWhere('name', 'user_id');
        $this->assertSame('varchar(30)', $sessionUserId['type']);
        $this->assertSame('utf8mb4_0900_bin', $sessionUserId['collation']);
    }
}
