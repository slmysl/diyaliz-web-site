<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Enums\AppointmentStatus;
use App\Models\AdminRolePermission;
use App\Models\AdminUser;
use App\Models\Appointment;
use App\Models\AppointmentActionLog;
use App\Models\BlogPost;
use App\Support\CuidV1;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class DomainModelPersistenceTest extends TestCase
{
    use DatabaseTransactions;

    public function test_cuid_models_generate_compatible_ids_and_keep_explicit_ids(): void
    {
        $user = new AdminUser([
            'name' => 'Test Admin',
            'email' => 'stage3-test@example.invalid',
            'passwordHash' => Hash::make('not-a-real-user-password'),
            'role' => AdminRole::ADMIN,
        ]);
        $user->id = 'cjld2cjxh0000qzrmn831i7rn';
        $user->save();

        $appointment = Appointment::create([
            'fullName' => 'Test Record',
            'phone' => '0000000000',
            'preferredDate' => '2026-11-17',
            'preferredTime' => '09:30',
            'status' => AppointmentStatus::PENDING,
        ]);

        $this->assertSame('cjld2cjxh0000qzrmn831i7rn', $user->id);
        $this->assertTrue(CuidV1::isCompatible($appointment->id));
        $this->assertSame('c', $appointment->id[0]);
    }

    public function test_json_enum_and_custom_timestamp_fields_round_trip(): void
    {
        $permission = AdminRolePermission::create([
            'role' => AdminRole::EDITOR,
            'permissions' => ['blog.read' => true, 'blog.publish' => false],
        ]);

        $log = AppointmentActionLog::create([
            'action' => 'stage3-test',
            'details' => 'synthetic test data',
        ]);

        $this->assertSame(['blog.read' => true, 'blog.publish' => false], $permission->fresh()->permissions);
        $this->assertSame(AdminRole::EDITOR, $permission->fresh()->role);
        $this->assertNotNull($permission->fresh()->updatedAt);
        $this->assertNotNull($log->fresh()->createdAt);
        $this->assertDatabaseHas('AppointmentActionLog', ['id' => $log->id]);
    }

    public function test_audit_foreign_keys_are_set_null_when_related_records_are_deleted(): void
    {
        $user = AdminUser::create([
            'name' => 'Test Admin',
            'email' => 'stage3-fk@example.invalid',
            'passwordHash' => Hash::make('not-a-real-user-password'),
            'role' => AdminRole::ADMIN,
        ]);

        $appointment = Appointment::create([
            'fullName' => 'Test Record',
            'phone' => '0000000000',
            'preferredDate' => '2026-11-17',
            'preferredTime' => '09:30',
        ]);

        $log = AppointmentActionLog::create([
            'appointmentId' => $appointment->id,
            'adminUserId' => $user->id,
            'action' => 'stage3-test',
        ]);

        $appointment->delete();
        $user->delete();
        $log->refresh();

        $this->assertNull($log->appointmentId);
        $this->assertNull($log->adminUserId);
    }

    public function test_existing_bcrypt_hashes_are_not_rehashed_on_admin_profile_save(): void
    {
        $hash = Hash::make('a-synthetic-existing-bcrypt-hash');
        $user = AdminUser::create([
            'name' => 'Test Admin',
            'email' => 'stage3-hash@example.invalid',
            'passwordHash' => $hash,
            'role' => AdminRole::ADMIN,
        ]);

        $user->name = 'Updated Test Admin';
        $user->save();

        $this->assertSame($hash, $user->fresh()->passwordHash);
        $this->assertTrue(Hash::check('a-synthetic-existing-bcrypt-hash', $user->fresh()->getAuthPassword()));
    }

    public function test_binary_unique_collations_allow_case_distinct_values_like_postgresql_c_collation(): void
    {
        foreach ([
            'Admin@example.invalid', 'admin@example.invalid',
            'cafe@example.invalid', 'caf'.chr(0xC3).chr(0xA9).'@example.invalid',
            'trail@example.invalid', 'trail@example.invalid ',
        ] as $email) {
            AdminUser::create([
                'name' => 'Test Admin',
                'email' => $email,
                'passwordHash' => Hash::make('synthetic-collation-password'),
                'role' => AdminRole::ADMIN,
            ]);
        }

        foreach ([
            'slug-case-test', 'Slug-Case-Test',
            'cafe-test', 'caf'.chr(0xC3).chr(0xA9).'-test',
            'trailing-test', 'trailing-test ',
        ] as $slug) {
            BlogPost::create([
                'title' => 'Test Article',
                'slug' => $slug,
                'content' => 'Synthetic migration test content',
            ]);
        }

        $this->assertDatabaseCount('AdminUser', 6);
        $this->assertDatabaseCount('BlogPost', 6);
    }

    public function test_admin_auth_provider_and_sanctum_use_admin_user(): void
    {
        $user = AdminUser::create([
            'name' => 'Test Admin',
            'email' => 'stage3-auth@example.invalid',
            'passwordHash' => Hash::make('synthetic-auth-password'),
            'role' => AdminRole::ADMIN,
        ]);

        $this->assertSame(AdminUser::class, config('auth.providers.users.model'));
        $this->assertSame('passwordHash', $user->getAuthPasswordName());
        $provider = Auth::guard('web')->getProvider();
        $retrieved = $provider->retrieveById($user->id);

        $this->assertSame($user->id, $retrieved->id);
        $this->assertTrue($provider->validateCredentials($retrieved, ['password' => 'synthetic-auth-password']));

        Route::middleware('auth:sanctum')->get('/api/stage3-auth-check', fn () => response()->json([
            'id' => Auth::user()->getAuthIdentifier(),
        ]));

        Auth::guard('web')->setUser($user);

        $this->getJson('/api/stage3-auth-check')->assertOk()->assertJson(['id' => $user->id]);
    }
}
