<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Enums\BlogPostStatus;
use App\Models\AdminUser;
use App\Models\AdminRolePermission;
use App\Models\BlogPost;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BlogApiTest extends TestCase
{
    use DatabaseTransactions;

    public function test_admin_can_create_blog_and_public_api_only_returns_published_posts(): void
    {
        $this->actingAs($this->admin(), 'sanctum');
        $created = $this->postJson('/api/admin/blog', ['title'=>'Synthetic Blog','slug'=>'synthetic-blog','content'=>'Synthetic content','excerpt'=>'Summary'], ['Origin'=>'http://localhost','Host'=>'localhost'])
            ->assertCreated()->assertJsonPath('post.status','DRAFT')->json('post');
        BlogPost::create(['title'=>'Public Post','slug'=>'public-post','content'=>'Public content','status'=>BlogPostStatus::PUBLISHED,'publishedAt'=>now()]);
        $this->getJson('/api/blog')->assertOk()->assertJsonCount(1,'posts')->assertJsonPath('posts.0.slug','public-post');
        $this->patchJson('/api/admin/blog/'.$created['id'], ['status'=>'PUBLISHED'], ['Origin'=>'http://localhost','Host'=>'localhost'])
            ->assertOk()->assertJsonPath('post.status','PUBLISHED');
    }

    public function test_slug_is_unique_and_public_post_detail_is_not_found_for_draft(): void
    {
        $draft=BlogPost::create(['title'=>'Private Post','slug'=>'private-post','content'=>'Hidden content']);
        $this->getJson('/api/blog/private-post')->assertNotFound();
        $this->actingAs($this->admin(), 'sanctum');
        $this->postJson('/api/admin/blog',['title'=>'Duplicate','slug'=>'private-post','content'=>'Text'],['Origin'=>'http://localhost','Host'=>'localhost'])->assertStatus(409);
        $this->assertNotNull($draft->fresh());
    }

    public function test_admin_with_create_and_publish_permissions_can_create_published_blog(): void
    {
        $admin = $this->adminWithPermissions(['blog.create' => true, 'blog.publish' => true]);
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/blog', [
                'title' => 'Synthetic Published Blog',
                'slug' => 'synthetic-published-blog',
                'content' => 'Synthetic content',
                'status' => 'PUBLISHED',
            ], ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertCreated()
            ->assertJsonPath('post.status', 'PUBLISHED');
    }

    public function test_admin_with_create_permission_cannot_create_published_blog_without_publish_permission(): void
    {
        $admin = $this->adminWithPermissions(['blog.create' => true, 'blog.publish' => false]);
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/blog', [
                'title' => 'Synthetic Unauthorized Published Blog',
                'slug' => 'synthetic-unauthorized-published-blog',
                'content' => 'Synthetic content',
                'status' => 'PUBLISHED',
            ], ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertForbidden()
            ->assertJsonPath('success', false)
            ->assertJsonPath('error', 'Blog yazısını yayınlama yetkiniz yok.');

        $this->assertDatabaseMissing('BlogPost', ['slug' => 'synthetic-unauthorized-published-blog']);
    }

    public function test_admin_with_create_permission_can_still_create_draft_without_publish_permission(): void
    {
        $admin = $this->adminWithPermissions(['blog.create' => true, 'blog.publish' => false]);
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/blog', [
                'title' => 'Synthetic Draft Blog',
                'slug' => 'synthetic-draft-blog',
                'content' => 'Synthetic content',
                'status' => 'DRAFT',
            ], ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertCreated()
            ->assertJsonPath('post.status', 'DRAFT');
    }

    public function test_published_posts_without_published_at_remain_public_for_legacy_compatibility(): void
    {
        $post = BlogPost::create(['title' => 'Legacy Published Post', 'slug' => 'legacy-published-post', 'content' => 'Synthetic content', 'status' => BlogPostStatus::PUBLISHED, 'publishedAt' => null]);

        $this->getJson('/api/blog')->assertOk()->assertJsonFragment(['slug' => $post->slug]);
        $this->getJson('/api/blog/'.$post->slug)->assertOk()->assertJsonPath('post.slug', $post->slug);
    }

    public function test_blog_creation_rejects_missing_origin(): void
    {
        $this->assertBlogCreationOriginRejected(['Host' => 'localhost']);
    }

    public function test_blog_creation_rejects_different_origin_host(): void
    {
        $this->assertBlogCreationOriginRejected(['Origin' => 'http://evil.example', 'Host' => 'localhost']);
    }

    public function test_blog_creation_rejects_different_origin_port(): void
    {
        $this->assertBlogCreationOriginRejected(['Origin' => 'http://localhost:8080', 'Host' => 'localhost']);
    }

    public function test_blog_creation_rejects_different_origin_scheme(): void
    {
        $this->assertBlogCreationOriginRejected(['Origin' => 'https://localhost', 'Host' => 'localhost']);
    }

    private function assertBlogCreationOriginRejected(array $headers): void
    {
        $this->actingAs($this->admin(), 'sanctum');
        $this->postJson('/api/admin/blog', [
            'title' => 'Synthetic Origin Test',
            'slug' => 'origin-test-'.uniqid(),
            'content' => 'Synthetic blog content for Origin validation.',
        ], $headers)->assertForbidden();
    }

    private function admin():AdminUser{return AdminUser::create(['name'=>'Synthetic Admin','email'=>uniqid('admin-',true).'@example.invalid','passwordHash'=>Hash::make('synthetic-password-123'),'role'=>AdminRole::SUPER_ADMIN,'isActive'=>true]);}

    private function adminWithPermissions(array $permissions): AdminUser
    {
        $admin = AdminUser::create([
            'name' => 'Synthetic Limited Admin',
            'email' => uniqid('limited-admin-', true).'@example.invalid',
            'passwordHash' => Hash::make('synthetic-password-123'),
            'role' => AdminRole::ADMIN,
            'isActive' => true,
        ]);
        AdminRolePermission::create(['role' => AdminRole::ADMIN->value, 'permissions' => $permissions]);
        return $admin;
    }
}
