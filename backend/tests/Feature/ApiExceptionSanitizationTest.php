<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Route;
use RuntimeException;
use Tests\TestCase;

class ApiExceptionSanitizationTest extends TestCase
{
    public function test_unexpected_api_exception_returns_a_generic_json_error(): void
    {
        Route::get('/api/__security-test/unexpected', static function () {
            throw new RuntimeException('SQLSTATE private-path-placeholder credential-placeholder');
        });

        $response = $this->getJson('/api/__security-test/unexpected')->assertInternalServerError();

        $response->assertJson([
            'success' => false,
            'error' => 'Beklenmeyen sunucu hatası.',
        ]);
        $response->assertDontSee('SQLSTATE private-path-placeholder credential-placeholder');
    }

    public function test_api_http_exception_message_is_not_returned_to_the_client(): void
    {
        Route::get('/api/__security-test/http-error', static function () {
            abort(404, 'private filesystem path placeholder');
        });

        $response = $this->getJson('/api/__security-test/http-error')->assertNotFound();

        $response->assertJson([
            'success' => false,
            'error' => 'İstek işlenemedi.',
        ]);
        $response->assertDontSee('private filesystem path placeholder');
    }
}
