<?php

namespace Tests\Feature;

use App\Support\SetupCode;
use Tests\TestCase;

class InstallerHttpTest extends TestCase
{
    private string $codePath;

    private string $envPath;

    protected function setUp(): void
    {
        parent::setUp();
        $this->codePath = tempnam(sys_get_temp_dir(), 'kurulum');
        @unlink($this->codePath);
        $this->envPath = tempnam(sys_get_temp_dir(), 'env');
        file_put_contents($this->envPath, file_get_contents(base_path('.env.example')));
        config(['install.code_path' => $this->codePath, 'install.env_path' => $this->envPath]);
    }

    protected function tearDown(): void
    {
        @unlink($this->codePath);
        @unlink($this->envPath);
        parent::tearDown();
    }

    public function test_without_code_file_install_routes_404_and_home_ok(): void
    {
        $this->get('/kurulum')->assertNotFound();
        $this->post('/kurulum')->assertNotFound();
        $this->get('/')->assertOk();
    }

    public function test_with_code_redirects_web_and_blocks_api(): void
    {
        SetupCode::generate();
        $this->get('/')->assertRedirect('/kurulum');
        $this->get('/hakkimizda')->assertRedirect('/kurulum');
        $this->getJson('/api/doctors')->assertStatus(503)
            ->assertJsonPath('error', 'Site kurulumu tamamlanmadı.');
        $this->getJson('/api/health')->assertOk();
    }

    public function test_form_shows_defaults(): void
    {
        SetupCode::generate();
        $response = $this->get('/kurulum');
        $response->assertOk()->assertSee('127.0.0.1')->assertSee('3306')->assertSee('https://localhost');
        $this->assertNull($response->headers->get('Set-Cookie'));
        $this->assertCount(0, $response->headers->getCookies());
    }

    public function test_malformed_env_falls_back_to_defaults(): void
    {
        SetupCode::generate();
        file_put_contents($this->envPath, "BAD LINE WITH SPACES=\nFOO=\"unterminated\n");
        $this->get('/kurulum')->assertOk()->assertSee('127.0.0.1');
    }

    public function test_post_with_foreign_origin_is_403(): void
    {
        SetupCode::generate();
        $this->post('/kurulum', [], ['Origin' => 'https://evil.example'])->assertForbidden();
        $this->post('/kurulum')->assertForbidden();
        $this->post('/kurulum', [], ['Origin' => 'http://localhost'])->assertStatus(501);
    }

    public function test_locked_code_shows_new_code_message(): void
    {
        SetupCode::generate();
        $data = json_decode(file_get_contents($this->codePath), true);
        $data['attempts'] = 10;
        file_put_contents($this->codePath, json_encode($data));
        $this->get('/kurulum')->assertOk()
            ->assertSee('Betiği tekrar çalıştırıp yeni kod alın')
            ->assertDontSee('<form', false);
    }
}
