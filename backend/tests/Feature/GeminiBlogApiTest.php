<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GeminiBlogApiTest extends TestCase
{
    use DatabaseTransactions;

    public function test_blog_generation_uses_server_side_gemini_and_keeps_expected_response_shape(): void
    {
        config(['services.gemini.api_key'=>'synthetic-test-key','services.gemini.model'=>'gemini-test']);
        Http::fake(['generativelanguage.googleapis.com/*'=>Http::response(['candidates'=>[['content'=>['parts'=>[['text'=>json_encode(['title'=>'Generated title','excerpt'=>'Generated excerpt','content'=>'Generated content','seoTitle'=>'SEO title','metaDescription'=>'A useful short description','keywords'=>['dialysis']],JSON_UNESCAPED_UNICODE)]]]]]],200)]);
        $this->actingAs($this->admin(),'sanctum')->postJson('/api/admin/blog/generate',['topic'=>'Kidney health education'],['Origin'=>'http://localhost','Host'=>'localhost'])
            ->assertOk()->assertJsonPath('success',true)->assertJsonPath('blog.title','Generated title')->assertJsonPath('blog.keywords.0','dialysis');
        Http::assertSent(fn($request)=>$request->hasHeader('x-goog-api-key','synthetic-test-key'));
    }

    public function test_blog_analysis_returns_scores_and_structured_checks(): void
    {
        config(['services.gemini.api_key'=>'synthetic-test-key','services.gemini.model'=>'gemini-test']);
        Http::fake(['generativelanguage.googleapis.com/*'=>Http::response(['candidates'=>[['content'=>['parts'=>[['text'=>json_encode(['seoScore'=>80,'contentScore'=>75,'summary'=>'Useful and clear.','contentChecks'=>[['name'=>'Readability','status'=>'good','detail'=>'Clear','recommendation'=>'Keep it concise.']],'healthWarnings'=>['A clinician should review health claims.'],'improvements'=>[['priority'=>'medium','area'=>'SEO','problem'=>'Short summary','suggestion'=>'Expand summary.']]],JSON_UNESCAPED_UNICODE)]]]]]],200)]);
        $response=$this->actingAs($this->admin(),'sanctum')->postJson('/api/admin/blog/analyze',['title'=>'A title that is long enough for SEO','slug'=>'health-topic','excerpt'=>'Short intro','content'=>str_repeat('Informative dialysis care. ',100),'metaDescription'=>str_repeat('A useful summary ',8)],['Origin'=>'http://localhost','Host'=>'localhost'])
            ->assertOk()->assertJsonPath('success',true)->assertJsonPath('analysis.contentScore',75);
        $this->assertIsInt($response->json('analysis.overallScore'));
        $this->assertNotEmpty($response->json('analysis.seoChecks'));
        $this->assertCount(7, $response->json('analysis.seoChecks'));
    }

    public function test_blog_analysis_rejects_invalid_gemini_scores(): void
    {
        config(['services.gemini.api_key'=>'synthetic-test-key','services.gemini.model'=>'gemini-test']);
        Http::fake(['generativelanguage.googleapis.com/*'=>Http::response(['candidates'=>[['content'=>['parts'=>[['text'=>json_encode(['seoScore'=>101,'contentScore'=>75,'summary'=>'Summary','contentChecks'=>[],'healthWarnings'=>[],'improvements'=>[]])]]]]]],200)]);

        $this->actingAs($this->admin(),'sanctum')->postJson('/api/admin/blog/analyze',['title'=>'An SEO title','slug'=>'health-topic','content'=>'Synthetic content'],['Origin'=>'http://localhost','Host'=>'localhost'])
            ->assertStatus(502)->assertJsonPath('success',false);
    }

    public function test_blog_generation_rejects_missing_origin(): void
    {
        $this->assertBlogGenerationOriginRejected(['Host' => 'localhost']);
    }

    public function test_blog_generation_rejects_different_origin_host(): void
    {
        $this->assertBlogGenerationOriginRejected(['Origin' => 'http://evil.example', 'Host' => 'localhost']);
    }

    public function test_blog_generation_rejects_different_origin_port(): void
    {
        $this->assertBlogGenerationOriginRejected(['Origin' => 'http://localhost:8080', 'Host' => 'localhost']);
    }

    public function test_blog_generation_rejects_different_origin_scheme(): void
    {
        $this->assertBlogGenerationOriginRejected(['Origin' => 'https://localhost', 'Host' => 'localhost']);
    }

    private function assertBlogGenerationOriginRejected(array $headers): void
    {
        $this->actingAs($this->admin(), 'sanctum')
            ->postJson('/api/admin/blog/generate', ['topic' => 'Synthetic dialysis education topic'], $headers)
            ->assertForbidden();
    }

    private function admin():AdminUser{return AdminUser::create(['name'=>'Synthetic Admin','email'=>uniqid('admin-',true).'@example.invalid','passwordHash'=>Hash::make('synthetic-password-123'),'role'=>AdminRole::SUPER_ADMIN,'isActive'=>true]);}
}
