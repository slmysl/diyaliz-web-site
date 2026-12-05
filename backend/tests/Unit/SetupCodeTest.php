<?php

namespace Tests\Unit;

use App\Support\SetupCode;
use Tests\TestCase;

class SetupCodeTest extends TestCase
{
    private string $path;

    protected function setUp(): void
    {
        parent::setUp();
        $this->path = tempnam(sys_get_temp_dir(), 'kurulum');
        @unlink($this->path);
        config(['install.code_path' => $this->path]);
    }

    protected function tearDown(): void
    {
        @unlink($this->path);
        parent::tearDown();
    }

    public function test_generate_returns_formatted_code_and_creates_file(): void
    {
        $code = SetupCode::generate();
        $this->assertMatchesRegularExpression('/^\d{4}-\d{4}$/', $code);
        $this->assertTrue(SetupCode::exists());
        $raw = file_get_contents($this->path);
        $this->assertStringNotContainsString($code, $raw);
        $this->assertStringNotContainsString(str_replace('-', '', $code), $raw);
    }

    public function test_verify_ok_ignores_dash_and_spaces(): void
    {
        $code = SetupCode::generate();
        $this->assertSame('ok', SetupCode::verify(str_replace('-', ' ', $code)));
    }

    public function test_wrong_increments_and_locks_at_ten(): void
    {
        $code = SetupCode::generate();
        for ($i = 0; $i < 9; $i++) {
            $this->assertSame('wrong', SetupCode::verify('00000000x'.($code === '0000-0000' ? '1' : '')));
        }
        $this->assertSame(1, SetupCode::remainingAttempts());
        $this->assertSame('locked', SetupCode::verify('1'));
        $this->assertSame('locked', SetupCode::verify($code));
    }

    public function test_expired(): void
    {
        $code = SetupCode::generate();
        $data = json_decode(file_get_contents($this->path), true);
        $data['expiresAt'] = time() - 1;
        file_put_contents($this->path, json_encode($data));
        $this->assertSame('expired', SetupCode::verify($code));
    }

    public function test_generate_replaces_previous_code(): void
    {
        $first = SetupCode::generate();
        do {
            $second = SetupCode::generate();
        } while ($second === $first);
        $this->assertSame('wrong', SetupCode::verify($first));
    }

    public function test_consume_deletes_file(): void
    {
        SetupCode::generate();
        SetupCode::consume();
        $this->assertFalse(SetupCode::exists());
        $this->assertSame('expired', SetupCode::verify('12345678'));
    }
}
