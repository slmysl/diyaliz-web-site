<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use App\Models\Center;
use App\Models\Page;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminPagesCentersApiTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Page::query()->delete();
        Center::query()->delete();
    }

    public function test_requires_auth_and_permission(): void
    {
        $this->getJson('/api/admin/pages')->assertUnauthorized();
        $this->getJson('/api/admin/centers')->assertUnauthorized();
        $this->actingAs($this->admin(AdminRole::EDITOR), 'sanctum');
        $this->getJson('/api/admin/pages')->assertForbidden();
        $this->putJson('/api/admin/pages/hakkimizda', $this->pageBody(), $this->h())->assertForbidden();
        $this->postJson('/api/admin/centers', $this->centerBody(), $this->h())->assertForbidden();
    }

    public function test_pages_list_defaults_in_order(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $this->getJson('/api/admin/pages')->assertOk()
            ->assertJsonPath('pages.0.slug', 'hakkimizda')
            ->assertJsonPath('pages.1.slug', 'misyon-vizyon')
            ->assertJsonPath('pages.2.slug', 'amac-hedefler')
            ->assertJsonPath('pages.0.updatedAt', null);
    }

    public function test_page_update_strips_script_and_stores(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $body = $this->pageBody('<p>Merhaba</p><script>alert(1)</script>');
        $this->putJson('/api/admin/pages/hakkimizda', $body, $this->h())->assertOk();
        $stored = Page::where('slug', 'hakkimizda')->first();
        $this->assertStringContainsString('Merhaba', $stored->bodyHtml);
        $this->assertStringNotContainsString('<script', $stored->bodyHtml);
        $this->getJson('/api/admin/pages')->assertJsonPath('pages.0.title', 'Başlık');
    }

    public function test_page_update_validation(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $this->putJson('/api/admin/pages/yok', $this->pageBody(), $this->h())->assertNotFound();
        foreach (['/media/pages/x.webp', '/uploads/blog/x.webp', 'https://evil.test/x.png'] as $img) {
            $this->putJson('/api/admin/pages/hakkimizda', $this->pageBody() + ['imageUrl' => $img], $this->h())->assertStatus(400);
        }
        $this->putJson('/api/admin/pages/hakkimizda', ['title' => '', 'bodyHtml' => ''], $this->h())->assertStatus(400);
        $this->putJson('/api/admin/pages/hakkimizda', $this->pageBody() + ['imageUrl' => '/uploads/pages/' . str_repeat('a', 32) . '.webp'], $this->h())->assertOk();
    }

    public function test_center_crud(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $a = $this->postJson('/api/admin/centers', $this->centerBody('A'), $this->h())->assertCreated()->json('center');
        $b = $this->postJson('/api/admin/centers', $this->centerBody('B') + ['linkUrl' => 'https://ornek.com'], $this->h())->assertCreated()->json('center');
        $this->assertGreaterThan($a['sortOrder'], $b['sortOrder']);
        $this->patchJson('/api/admin/centers/' . $a['id'], ['name' => 'A2', 'linkUrl' => null], $this->h())->assertOk()->assertJsonPath('center.name', 'A2');
        $this->deleteJson('/api/admin/centers/' . $b['id'], [], $this->h())->assertOk();
        $this->assertSame(1, Center::count());
        $this->deleteJson('/api/admin/centers/' . $b['id'], [], $this->h())->assertNotFound();
    }

    public function test_center_link_validation(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        foreach (['javascript:alert(1)', 'ornek.com', '//ornek.com'] as $u) {
            $this->postJson('/api/admin/centers', $this->centerBody() + ['linkUrl' => $u], $this->h())->assertStatus(400);
        }
    }

    public function test_reorder_requires_full_permutation(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $a = $this->postJson('/api/admin/centers', $this->centerBody('A'), $this->h())->json('center.id');
        $b = $this->postJson('/api/admin/centers', $this->centerBody('B'), $this->h())->json('center.id');
        $this->putJson('/api/admin/centers/order', ['ids' => [$a]], $this->h())->assertStatus(400);
        $this->putJson('/api/admin/centers/order', ['ids' => [$a, $a]], $this->h())->assertStatus(400);
        $this->putJson('/api/admin/centers/order', ['ids' => [$b, $a]], $this->h())->assertOk();
        $this->getJson('/api/admin/centers')->assertJsonPath('centers.0.id', $b)->assertJsonPath('centers.1.id', $a);
    }

    private function pageBody(string $html = '<p>x</p>'): array
    {
        return ['title' => 'Başlık', 'intro' => null, 'bodyHtml' => $html];
    }

    private function centerBody(string $name = 'Merkez'): array
    {
        return ['name' => $name, 'description' => 'Açıklama'];
    }

    private function admin(AdminRole $role): AdminUser
    {
        return AdminUser::create(['name' => 'Synthetic Admin', 'email' => uniqid('admin-', true).'@example.invalid', 'passwordHash' => Hash::make('synthetic-password-123'), 'role' => $role, 'isActive' => true]);
    }

    private function h(): array
    {
        return ['Origin' => 'http://localhost', 'Host' => 'localhost'];
    }
}
