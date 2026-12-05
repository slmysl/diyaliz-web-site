<?php

namespace Tests\Unit;

use App\Support\EnvFileWriter;
use Dotenv\Dotenv;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class EnvFileWriterTest extends TestCase
{
    private string $path;

    protected function setUp(): void
    {
        $this->path = tempnam(sys_get_temp_dir(), 'envw');
    }

    protected function tearDown(): void
    {
        @unlink($this->path);
    }

    public function test_replaces_existing_key_and_keeps_other_lines(): void
    {
        file_put_contents($this->path, "A=1\n# yorum\nB=2\n");
        (new EnvFileWriter($this->path))->set(['B' => '3']);
        $this->assertSame("A=1\n# yorum\nB=3\n", file_get_contents($this->path));
    }

    public function test_appends_missing_key(): void
    {
        file_put_contents($this->path, "A=1\n");
        (new EnvFileWriter($this->path))->set(['C' => 'x']);
        $this->assertSame("A=1\nC=x\n", file_get_contents($this->path));

        file_put_contents($this->path, 'A=1');
        (new EnvFileWriter($this->path))->set(['C' => 'x']);
        $this->assertSame("A=1\nC=x\n", file_get_contents($this->path));
    }

    public function test_special_values_round_trip(): void
    {
        file_put_contents($this->path, '');
        $values = ['K1' => 'p@ss #1', 'K2' => 'a"b', 'K3' => 'c$d', 'K4' => 'e\f', 'K5' => ''];
        (new EnvFileWriter($this->path))->set($values);
        $parsed = Dotenv::parse(file_get_contents($this->path));
        foreach ($values as $k => $v) {
            $this->assertSame($v, $parsed[$k], $k);
        }
    }

    public function test_rejects_newline(): void
    {
        file_put_contents($this->path, "A=1\n");
        try {
            (new EnvFileWriter($this->path))->set(['A' => "x\ny"]);
            $this->fail('Exception bekleniyordu.');
        } catch (InvalidArgumentException) {
        }
        $this->assertSame("A=1\n", file_get_contents($this->path));
    }

    public function test_get_reads_unquoted_and_quoted(): void
    {
        file_put_contents($this->path, "A=1\nB=\"x y\"\n");
        $w = new EnvFileWriter($this->path);
        $this->assertSame('1', $w->get('A'));
        $this->assertSame('x y', $w->get('B'));
        $this->assertNull($w->get('Z'));
    }

    public function test_crlf_file_keeps_crlf(): void
    {
        file_put_contents($this->path, "A=1\r\nB=2\r\n");
        (new EnvFileWriter($this->path))->set(['B' => '3']);
        $this->assertSame("A=1\r\nB=3\r\n", file_get_contents($this->path));
    }

    public function test_replaces_every_duplicate_key(): void
    {
        file_put_contents($this->path, "A=1\nB=2\nC=3\nB=4\n");
        $w = new EnvFileWriter($this->path);
        $w->set(['B' => '5']);
        $this->assertSame("A=1\nB=5\nC=3\nB=5\n", file_get_contents($this->path));
        $this->assertSame('5', $w->get('B'));
    }
}
