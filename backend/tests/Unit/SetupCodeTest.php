<?php

namespace Tests\Unit;

use App\Support\SetupCode;
use Tests\Support\UnreadableFileStream;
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
        UnreadableFileStream::unregister();
        if (is_dir($this->path)) {
            @rmdir($this->path);
        }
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
        $wrong = str_pad((string) (((int) str_replace('-', '', $code) + 1) % 100000000), 8, '0', STR_PAD_LEFT);
        for ($i = 0; $i < 9; $i++) {
            $this->assertSame('wrong', SetupCode::verify($wrong));
        }
        $this->assertSame(1, SetupCode::remainingAttempts());
        $this->assertSame('locked', SetupCode::verify($wrong));
        $this->assertSame('locked', SetupCode::verify($code));
    }

    public function test_empty_and_non_digit_input_counts_as_wrong(): void
    {
        SetupCode::generate();
        $this->assertSame('wrong', SetupCode::verify(''));
        $this->assertSame('wrong', SetupCode::verify('abc-'));
        $this->assertSame(8, SetupCode::remainingAttempts());
    }

    public function test_verify_after_consume_does_not_recreate_file(): void
    {
        $code = SetupCode::generate();
        SetupCode::consume();
        $this->assertSame('expired', SetupCode::verify($code));
        $this->assertFileDoesNotExist($this->path);
    }

    public function test_empty_file_does_not_count_as_existing(): void
    {
        file_put_contents($this->path, '');
        $this->assertFalse(SetupCode::exists());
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

    public function test_status_reports_state_without_counting_attempts(): void
    {
        SetupCode::generate();
        $this->assertSame('ok', SetupCode::status());
        $this->assertSame(10, SetupCode::remainingAttempts());

        $data = json_decode(file_get_contents($this->path), true);
        $data['attempts'] = 10;
        file_put_contents($this->path, json_encode($data));
        $this->assertSame('locked', SetupCode::status());

        $data['attempts'] = 0;
        $data['expiresAt'] = time() - 1;
        file_put_contents($this->path, json_encode($data));
        $this->assertSame('expired', SetupCode::status());
    }

    public function test_unreadable_file_counts_as_missing(): void
    {
        config(['install.code_path' => UnreadableFileStream::register()]);
        $this->assertTrue(is_file((string) config('install.code_path')));

        $this->assertFalse(SetupCode::exists());
        $this->assertSame('expired', SetupCode::status());
        $this->assertSame(0, SetupCode::remainingAttempts());
    }

    public function test_consume_reports_success(): void
    {
        SetupCode::generate();
        $this->assertTrue(SetupCode::consume());
        $this->assertFileDoesNotExist($this->path);
        $this->assertTrue(SetupCode::consume(), 'Nothing to delete counts as success.');
    }

    public function test_consume_reports_failure_when_path_cannot_be_removed(): void
    {
        mkdir($this->path);
        $this->assertFalse(SetupCode::consume());
    }
}
