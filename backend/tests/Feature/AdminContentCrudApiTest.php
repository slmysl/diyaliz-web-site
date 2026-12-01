<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use App\Models\Doctor;
use App\Models\FAQ;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminContentCrudApiTest extends TestCase
{
    use DatabaseTransactions;

    public function test_super_admin_can_create_and_update_faq(): void
    {
        $this->actingAs($this->admin(), 'sanctum');
        $headers = ['Origin' => 'http://localhost', 'Host' => 'localhost'];
        $created = $this->postJson('/api/admin/faq', ['question' => 'Synthetic question', 'answer' => 'Synthetic answer'], $headers)
            ->assertCreated()->assertJsonPath('success', true)->json('faq');

        $this->patchJson('/api/admin/faq/'.$created['id'], ['question' => 'Updated question'], $headers)
            ->assertOk()->assertJsonPath('faq.question', 'Updated question');
        $this->assertSame('Updated question', FAQ::findOrFail($created['id'])->question);
    }

    public function test_faq_update_rejects_fractional_sort_order(): void
    {
        $this->actingAs($this->admin(), 'sanctum');
        $faq = FAQ::create(['question' => 'Synthetic question', 'answer' => 'Synthetic answer']);

        $this->patchJson('/api/admin/faq/'.$faq->id, ['sortOrder' => 1.5], [
            'Origin' => 'http://localhost',
            'Host' => 'localhost',
        ])->assertBadRequest();

        $this->assertSame(0, $faq->fresh()->sortOrder);
    }

    public function test_doctor_admin_list_requires_permission(): void
    {
        $this->getJson('/api/admin/doctors')->assertUnauthorized();
        $this->actingAs($this->admin(), 'sanctum');
        Doctor::create(['name' => 'Synthetic Doctor', 'title' => 'Specialist']);
        $this->getJson('/api/admin/doctors')->assertOk()->assertJsonPath('success', true)->assertJsonCount(1, 'doctors');
    }

    public function test_doctor_list_rejects_array_query_filters(): void
    {
        $this->actingAs($this->admin(), 'sanctum');

        $this->getJson('/api/admin/doctors?q%5B%5D=doctor')->assertBadRequest();
        $this->getJson('/api/admin/doctors?published%5B%5D=true')->assertBadRequest();
    }

    public function test_blog_list_rejects_array_query_filters(): void
    {
        $this->actingAs($this->admin(), 'sanctum');

        $this->getJson('/api/admin/blog?q%5B%5D=post')->assertBadRequest();
        $this->getJson('/api/admin/blog?status%5B%5D=DRAFT')->assertBadRequest();
    }

    public function test_doctor_creation_rejects_protocol_relative_image_url(): void
    {
        $this->actingAs($this->admin(), 'sanctum');

        $this->postJson('/api/admin/doctors', [
            'name' => 'Synthetic Doctor',
            'title' => 'Specialist',
            'imageUrl' => '//external.example/image.webp',
        ], ['Origin' => 'http://localhost', 'Host' => 'localhost'])->assertBadRequest();
    }

    public function test_blog_creation_rejects_protocol_relative_cover_image_url(): void
    {
        $this->actingAs($this->admin(), 'sanctum');

        $this->postJson('/api/admin/blog', [
            'title' => 'Synthetic Blog Post',
            'content' => 'Synthetic blog content.',
            'coverImage' => '//external.example/image.webp',
        ], ['Origin' => 'http://localhost', 'Host' => 'localhost'])->assertBadRequest();
    }

    public function test_blog_update_rejects_null_status_instead_of_defaulting_to_draft(): void
    {
        $this->actingAs($this->admin(), 'sanctum');
        $post = \App\Models\BlogPost::create([
            'title' => 'Synthetic Published Post',
            'slug' => 'synthetic-published-post',
            'content' => 'Synthetic content.',
            'status' => \App\Enums\BlogPostStatus::PUBLISHED,
            'publishedAt' => now(),
        ]);

        $this->patchJson('/api/admin/blog/'.$post->id, ['status' => null], [
            'Origin' => 'http://localhost',
            'Host' => 'localhost',
        ])->assertBadRequest();

        $this->assertSame(\App\Enums\BlogPostStatus::PUBLISHED, $post->fresh()->status);
    }

    public function test_doctor_creation_rejects_missing_origin(): void
    {
        $this->assertPostOriginDenied('/api/admin/doctors', ['name' => 'Synthetic Doctor', 'title' => 'Specialist'], ['Host' => 'localhost']);
    }

    public function test_doctor_creation_rejects_different_origin_host(): void
    {
        $this->assertPostOriginDenied('/api/admin/doctors', ['name' => 'Synthetic Doctor', 'title' => 'Specialist'], ['Origin' => 'http://evil.example', 'Host' => 'localhost']);
    }

    public function test_doctor_creation_rejects_different_origin_port(): void
    {
        $this->assertPostOriginDenied('/api/admin/doctors', ['name' => 'Synthetic Doctor', 'title' => 'Specialist'], ['Origin' => 'http://localhost:8080', 'Host' => 'localhost']);
    }

    public function test_doctor_creation_rejects_different_origin_scheme(): void
    {
        $this->assertPostOriginDenied('/api/admin/doctors', ['name' => 'Synthetic Doctor', 'title' => 'Specialist'], ['Origin' => 'https://localhost', 'Host' => 'localhost']);
    }

    public function test_faq_creation_rejects_missing_origin(): void
    {
        $this->assertPostOriginDenied('/api/admin/faq', ['question' => 'Synthetic question', 'answer' => 'Synthetic answer'], ['Host' => 'localhost']);
    }

    public function test_faq_creation_rejects_different_origin_host(): void
    {
        $this->assertPostOriginDenied('/api/admin/faq', ['question' => 'Synthetic question', 'answer' => 'Synthetic answer'], ['Origin' => 'http://evil.example', 'Host' => 'localhost']);
    }

    public function test_faq_creation_rejects_different_origin_port(): void
    {
        $this->assertPostOriginDenied('/api/admin/faq', ['question' => 'Synthetic question', 'answer' => 'Synthetic answer'], ['Origin' => 'http://localhost:8080', 'Host' => 'localhost']);
    }

    public function test_faq_creation_rejects_different_origin_scheme(): void
    {
        $this->assertPostOriginDenied('/api/admin/faq', ['question' => 'Synthetic question', 'answer' => 'Synthetic answer'], ['Origin' => 'https://localhost', 'Host' => 'localhost']);
    }

    public function test_gallery_creation_rejects_missing_origin(): void
    {
        $this->assertPostOriginDenied('/api/admin/gallery', ['title' => 'Synthetic image', 'imageUrl' => '/uploads/gallery/synthetic.webp'], ['Host' => 'localhost']);
    }

    public function test_gallery_creation_rejects_different_origin_host(): void
    {
        $this->assertPostOriginDenied('/api/admin/gallery', ['title' => 'Synthetic image', 'imageUrl' => '/uploads/gallery/synthetic.webp'], ['Origin' => 'http://evil.example', 'Host' => 'localhost']);
    }

    public function test_gallery_creation_rejects_different_origin_port(): void
    {
        $this->assertPostOriginDenied('/api/admin/gallery', ['title' => 'Synthetic image', 'imageUrl' => '/uploads/gallery/synthetic.webp'], ['Origin' => 'http://localhost:8080', 'Host' => 'localhost']);
    }

    public function test_gallery_creation_rejects_different_origin_scheme(): void
    {
        $this->assertPostOriginDenied('/api/admin/gallery', ['title' => 'Synthetic image', 'imageUrl' => '/uploads/gallery/synthetic.webp'], ['Origin' => 'https://localhost', 'Host' => 'localhost']);
    }

    private function assertPostOriginDenied(string $uri, array $payload, array $headers): void
    {
        $this->actingAs($this->admin(), 'sanctum');
        $this->postJson($uri, $payload, $headers)->assertForbidden();
    }

    private function admin(): AdminUser
    {
        return AdminUser::create(['name' => 'Synthetic Admin', 'email' => uniqid('admin-', true).'@example.invalid', 'passwordHash' => Hash::make('synthetic-password-123'), 'role' => AdminRole::SUPER_ADMIN, 'isActive' => true]);
    }
}
