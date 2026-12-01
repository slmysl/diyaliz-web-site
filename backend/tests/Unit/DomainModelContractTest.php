<?php

namespace Tests\Unit;

use App\Enums\AdminRole;
use App\Enums\AppointmentStatus;
use App\Enums\BlogPostStatus;
use App\Models\AdminRolePermission;
use App\Models\AdminUser;
use App\Models\Appointment;
use App\Models\AppointmentActionLog;
use App\Models\BlogPost;
use App\Models\Doctor;
use App\Models\FAQ;
use App\Models\GalleryImage;
use App\Models\SiteSettings;
use Tests\TestCase;

class DomainModelContractTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        $classes = [
            AdminRole::class,
            AppointmentStatus::class,
            BlogPostStatus::class,
            AdminRolePermission::class,
            AdminUser::class,
            Appointment::class,
            AppointmentActionLog::class,
            BlogPost::class,
            Doctor::class,
            FAQ::class,
            GalleryImage::class,
            SiteSettings::class,
        ];

        $missing = array_values(array_filter($classes, static fn (string $class): bool => ! class_exists($class)));

        $this->assertSame([], $missing, 'The domain enums and models have not been implemented.');
    }

    public function test_enums_match_the_prisma_values(): void
    {
        $this->assertSame(['SUPER_ADMIN', 'ADMIN', 'EDITOR'], array_column(AdminRole::cases(), 'value'));
        $this->assertSame(['PENDING', 'CONFIRMED', 'REJECTED', 'CANCELLED', 'COMPLETED'], array_column(AppointmentStatus::cases(), 'value'));
        $this->assertSame(['DRAFT', 'PUBLISHED'], array_column(BlogPostStatus::cases(), 'value'));
    }

    public function test_models_use_the_source_table_names_and_string_primary_keys(): void
    {
        $models = [
            AdminRolePermission::class => 'AdminRolePermission',
            AdminUser::class => 'AdminUser',
            Appointment::class => 'Appointment',
            AppointmentActionLog::class => 'AppointmentActionLog',
            BlogPost::class => 'BlogPost',
            Doctor::class => 'Doctor',
            FAQ::class => 'FAQ',
            GalleryImage::class => 'GalleryImage',
            SiteSettings::class => 'SiteSettings',
        ];

        foreach ($models as $class => $table) {
            $model = new $class();

            $this->assertSame($table, $model->getTable());
            $this->assertSame('id', $model->getKeyName());
            $this->assertSame('string', $model->getKeyType());
            $this->assertFalse($model->getIncrementing());
        }
    }

    public function test_timestamp_columns_match_the_source_schema(): void
    {
        foreach ([AdminUser::class, Appointment::class, Doctor::class, BlogPost::class, GalleryImage::class, FAQ::class] as $class) {
            $model = new $class();
            $this->assertSame('createdAt', $model->getCreatedAtColumn());
            $this->assertSame('updatedAt', $model->getUpdatedAtColumn());
        }

        $action = new AppointmentActionLog();
        $this->assertSame('createdAt', $action->getCreatedAtColumn());
        $this->assertNull($action->getUpdatedAtColumn());

        foreach ([AdminRolePermission::class, SiteSettings::class] as $class) {
            $model = new $class();
            $this->assertNull($model->getCreatedAtColumn());
            $this->assertSame('updatedAt', $model->getUpdatedAtColumn());
        }
    }

    public function test_model_casts_preserve_enums_json_and_dates(): void
    {
        $this->assertSame(AdminRole::class, (new AdminUser())->getCasts()['role']);
        $this->assertSame('boolean', (new AdminUser())->getCasts()['isActive']);
        $this->assertSame(AppointmentStatus::class, (new Appointment())->getCasts()['status']);
        $this->assertSame('date', (new Appointment())->getCasts()['preferredDate']);
        $this->assertSame(BlogPostStatus::class, (new BlogPost())->getCasts()['status']);
        $this->assertSame('array', (new AdminRolePermission())->getCasts()['permissions']);
    }

    public function test_audit_relationships_and_custom_auth_password_column_are_defined(): void
    {
        $this->assertInstanceOf(AppointmentActionLog::class, (new Appointment())->actionLogs()->getRelated());
        $this->assertInstanceOf(AppointmentActionLog::class, (new AdminUser())->appointmentActions()->getRelated());
        $this->assertInstanceOf(Appointment::class, (new AppointmentActionLog())->appointment()->getRelated());
        $this->assertInstanceOf(AdminUser::class, (new AppointmentActionLog())->adminUser()->getRelated());
        $this->assertSame('passwordHash', (new AdminUser())->getAuthPasswordName());
    }
}
