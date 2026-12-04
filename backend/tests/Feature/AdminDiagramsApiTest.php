<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use App\Models\Diagram;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminDiagramsApiTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Diagram::query()->delete();
    }

    public function test_list_requires_auth(): void
    {
        $this->getJson('/api/admin/diagrams')->assertUnauthorized();
    }

    public function test_editor_without_permission_gets_403(): void
    {
        $this->diagram('faaliyet');
        $this->actingAs($this->admin(AdminRole::EDITOR), 'sanctum');

        $this->getJson('/api/admin/diagrams')->assertForbidden();
        $this->putJson('/api/admin/diagrams/faaliyet', $this->body('X'), $this->originHeaders())->assertForbidden();
    }

    public function test_super_admin_lists_diagrams(): void
    {
        $this->diagram('organizasyon', 'vertical');
        $this->diagram('faaliyet');
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');

        $this->getJson('/api/admin/diagrams')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('diagrams.0.slug', 'faaliyet')
            ->assertJsonPath('diagrams.1.slug', 'organizasyon')
            ->assertJsonPath('diagrams.1.orientation', 'vertical');
    }

    public function test_update_round_trips_turkish_labels(): void
    {
        $this->diagram('faaliyet');
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $body = $this->body("DİYALİZ MERKEZİ\nSKS SETİ", 'ÇALIŞAN GÖRÜŞ ÖNERİ VE ŞİKÂYET');

        $this->putJson('/api/admin/diagrams/faaliyet', $body, $this->originHeaders())
            ->assertOk()->assertJsonPath('diagram.root.label', "DİYALİZ MERKEZİ\nSKS SETİ");

        $this->getJson('/api/admin/diagrams')
            ->assertJsonPath('diagrams.0.root.label', "DİYALİZ MERKEZİ\nSKS SETİ")
            ->assertJsonPath('diagrams.0.root.children.0.label', 'ÇALIŞAN GÖRÜŞ ÖNERİ VE ŞİKÂYET');
        $this->assertSame('ÇALIŞAN GÖRÜŞ ÖNERİ VE ŞİKÂYET', Diagram::where('slug', 'faaliyet')->first()->root['children'][0]['label']);
    }

    public function test_update_rejects_invalid_tree(): void
    {
        $this->diagram('faaliyet');
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $body = $this->body('YENİ');
        $body['root']['color'] = 'pink';

        $this->putJson('/api/admin/diagrams/faaliyet', $body, $this->originHeaders())
            ->assertBadRequest()->assertJsonPath('success', false);
        $this->assertSame('KÖK', Diagram::where('slug', 'faaliyet')->first()->root['label']);
    }

    public function test_update_unknown_slug_404(): void
    {
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $this->putJson('/api/admin/diagrams/yok', $this->body('X'), $this->originHeaders())->assertNotFound();
    }

    public function test_update_rejects_foreign_origin(): void
    {
        $this->diagram('faaliyet');
        $this->actingAs($this->admin(AdminRole::SUPER_ADMIN), 'sanctum');
        $this->putJson('/api/admin/diagrams/faaliyet', $this->body('X'), ['Origin' => 'http://evil.test', 'Host' => 'localhost'])
            ->assertForbidden();
    }

    private function diagram(string $slug, string $orientation = 'horizontal'): Diagram
    {
        return Diagram::create([
            'slug' => $slug,
            'title' => 'Şema',
            'orientation' => $orientation,
            'root' => ['id' => 'root', 'label' => 'KÖK', 'color' => 'navy', 'dashedLinkTo' => null, 'children' => []],
        ]);
    }

    private function body(string $rootLabel, string $childLabel = 'ALT'): array
    {
        return [
            'title' => 'Kurumsal Faaliyet Şeması',
            'orientation' => 'horizontal',
            'root' => [
                'id' => 'root', 'label' => $rootLabel, 'color' => 'black', 'dashedLinkTo' => null,
                'children' => [['id' => 'a', 'label' => $childLabel, 'color' => 'orange', 'dashedLinkTo' => null, 'children' => []]],
            ],
        ];
    }

    private function admin(AdminRole $role): AdminUser
    {
        return AdminUser::create(['name' => 'Synthetic Admin', 'email' => uniqid('admin-', true).'@example.invalid', 'passwordHash' => Hash::make('synthetic-password-123'), 'role' => $role, 'isActive' => true]);
    }

    private function originHeaders(): array
    {
        return ['Origin' => 'http://localhost', 'Host' => 'localhost'];
    }
}
