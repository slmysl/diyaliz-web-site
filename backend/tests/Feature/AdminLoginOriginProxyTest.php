<?php

namespace Tests\Feature;

use Illuminate\Http\Request;
use Tests\TestCase;

class AdminLoginOriginProxyTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['sanctum.stateful' => ['localhost:3000', '127.0.0.1:8000']]);
    }

    public function test_laravel_exposes_both_raw_upstream_host_and_trusted_forwarded_frontend_host(): void
    {
        $this->app['router']->get('/__tests/proxy-request-origin', static function (Request $request) {
            return response()->json([
                'raw_host' => $request->headers->get('HOST'),
                'frontend_origin' => $request->getSchemeAndHttpHost(),
            ]);
        });

        $this->get('http://127.0.0.1:8000/__tests/proxy-request-origin', [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
        ])->assertOk()
            ->assertJsonPath('raw_host', '127.0.0.1:8000')
            ->assertJsonPath('frontend_origin', 'http://localhost:3000');
    }

    public function test_login_accepts_the_allowlisted_browser_origin_and_matching_referer_behind_laravel_proxy(): void
    {
        $this->post('http://127.0.0.1:8000/api/admin/login', [], [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Origin' => 'http://localhost:3000',
            'Referer' => 'http://localhost:3000/admin/giris',
            'Content-Type' => 'text/plain',
        ])->assertUnsupportedMediaType();
    }

    public function test_login_uses_the_allowlisted_browser_origin_when_the_browser_omits_referer(): void
    {
        $this->post('http://127.0.0.1:8000/api/admin/login', [], [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Origin' => 'http://localhost:3000',
            'Content-Type' => 'text/plain',
        ])->assertUnsupportedMediaType();
    }

    public function test_login_rejects_a_browser_origin_host_not_in_the_sanctum_frontend_allowlist(): void
    {
        $this->post('http://127.0.0.1:8000/api/admin/login', [], [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Origin' => 'http://evil.example',
            'Referer' => 'http://evil.example/admin/giris',
            'Content-Type' => 'text/plain',
        ])->assertForbidden();
    }

    public function test_login_rejects_a_browser_origin_with_a_different_frontend_port(): void
    {
        $this->post('http://127.0.0.1:8000/api/admin/login', [], [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Origin' => 'http://localhost:3001',
            'Referer' => 'http://localhost:3001/admin/giris',
            'Content-Type' => 'text/plain',
        ])->assertForbidden();
    }

    public function test_login_does_not_treat_the_laravel_backend_origin_as_the_frontend_origin(): void
    {
        $this->postJson('http://127.0.0.1:8000/api/admin/login', [
            'email' => 'synthetic-backend-origin@example.invalid',
            'password' => 'synthetic-password-only',
        ], [
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Origin' => 'http://127.0.0.1:8000',
            'Referer' => 'http://127.0.0.1:8000/admin/giris',
        ])->assertForbidden();
    }

    public function test_login_rejects_a_missing_origin_even_when_referer_is_allowlisted(): void
    {
        $this->post('http://127.0.0.1:8000/api/admin/login', [], [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Referer' => 'http://localhost:3000/admin/giris',
            'Content-Type' => 'text/plain',
        ])->assertForbidden();
    }

    public function test_login_rejects_a_referer_that_does_not_match_the_allowlisted_origin(): void
    {
        $this->post('http://127.0.0.1:8000/api/admin/login', [], [
            'Host' => '127.0.0.1:8000',
            'X-Forwarded-Host' => 'localhost:3000',
            'X-Forwarded-Proto' => 'http',
            'Origin' => 'http://localhost:3000',
            'Referer' => 'http://localhost:3001/admin/giris',
            'Content-Type' => 'text/plain',
        ])->assertForbidden();
    }
}
