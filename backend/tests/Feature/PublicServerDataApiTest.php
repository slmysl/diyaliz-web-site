<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Enums\AppointmentStatus;
use App\Enums\BlogPostStatus;
use App\Models\AdminUser;
use App\Models\Appointment;
use App\Models\AppointmentActionLog;
use App\Models\BlogPost;
use App\Models\Doctor;
use App\Models\FAQ;
use App\Models\GalleryImage;
use App\Models\SiteSettings;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PublicServerDataApiTest extends TestCase
{
    use DatabaseTransactions;

    public function test_public_doctors_and_site_settings_return_only_frontend_fields(): void
    {
        Doctor::create(['name' => 'Synthetic Published Doctor', 'title' => 'Uzman', 'sortOrder' => 2, 'isPublished' => true]);
        Doctor::create(['name' => 'Synthetic Hidden Doctor', 'title' => 'Uzman', 'sortOrder' => 1, 'isPublished' => false]);
        SiteSettings::create(['id' => 'main', 'siteName' => 'Synthetic Clinic', 'phone' => '000', 'email' => 'clinic@example.invalid', 'address' => 'Synthetic address', 'mapUrl' => 'https://example.invalid/map', 'workingHours' => 'Synthetic hours']);

        $this->getJson('/api/doctors')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'doctors')
            ->assertJsonPath('doctors.0.name', 'Synthetic Published Doctor');

        $this->getJson('/api/site-settings')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('settings.siteName', 'Synthetic Clinic')
            ->assertJsonPath('settings.workingHours', 'Synthetic hours')
            ->assertJsonMissingPath('settings.passwordHash');
    }

    public function test_admin_dashboard_requires_an_authenticated_admin(): void
    {
        $this->getJson('/api/admin/dashboard')->assertUnauthorized();
    }

    public function test_admin_dashboard_returns_summary_and_recent_records(): void
    {
        $admin = AdminUser::create(['name' => 'Synthetic Dashboard Admin', 'email' => 'dashboard-admin@example.invalid', 'passwordHash' => Hash::make('synthetic-dashboard-password'), 'role' => AdminRole::SUPER_ADMIN, 'isActive' => true]);
        $appointment = Appointment::create(['fullName' => 'Synthetic Dashboard Patient', 'phone' => '000', 'preferredDate' => now()->toDateString(), 'preferredTime' => '10:30', 'status' => AppointmentStatus::PENDING]);
        AppointmentActionLog::create(['appointmentId' => $appointment->id, 'adminUserId' => $admin->id, 'action' => 'Synthetic action', 'details' => 'Synthetic details']);
        Doctor::create(['name' => 'Synthetic Doctor', 'title' => 'Uzman', 'isPublished' => true]);
        BlogPost::create(['title' => 'Synthetic Blog', 'slug' => 'synthetic-blog', 'content' => 'Content', 'status' => BlogPostStatus::PUBLISHED, 'publishedAt' => now()]);
        GalleryImage::create(['title' => 'Synthetic image', 'imageUrl' => '/uploads/gallery/synthetic.webp']);
        FAQ::create(['question' => 'Synthetic question', 'answer' => 'Synthetic answer']);
        SiteSettings::create(['id' => 'main', 'siteName' => 'Synthetic Clinic']);
        $this->postJson('http://127.0.0.1:8000/api/admin/login', ['email' => $admin->email, 'password' => 'synthetic-dashboard-password'], [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Origin' => 'http://localhost:3000',
            'Referer' => 'http://localhost:3000/admin/giris',
        ])->assertOk();

        $this->getJson('/api/admin/dashboard')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('admin.name', 'Synthetic Dashboard Admin')
            ->assertJsonPath('pendingAppointments', 1)
            ->assertJsonPath('doctorCount', 1)
            ->assertJsonPath('publishedDoctorCount', 1)
            ->assertJsonPath('blogCount', 1)
            ->assertJsonPath('publishedBlogCount', 1)
            ->assertJsonPath('galleryCount', 1)
            ->assertJsonPath('faqCount', 1)
            ->assertJsonPath('recentAppointments.0.fullName', 'Synthetic Dashboard Patient')
            ->assertJsonPath('recentActions.0.adminUser.name', 'Synthetic Dashboard Admin')
            ->assertJsonCount(6, 'months');
    }
}
