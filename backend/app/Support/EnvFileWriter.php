<?php

namespace App\Support;

use Dotenv\Dotenv;
use InvalidArgumentException;
use RuntimeException;

final class EnvFileWriter
{
    public function __construct(private string $path) {}

    /**
     * @param  array<string, string>  $values
     */
    public function set(array $values): void
    {
        foreach ($values as $value) {
            if (preg_match('/[\r\n]/', (string) $value)) {
                throw new InvalidArgumentException('Değer satır sonu içeremez.');
            }
        }

        $content = is_file($this->path) ? file_get_contents($this->path) : '';
        if ($content === false) {
            throw new RuntimeException('.env yazılamadı.');
        }
        $eol = str_contains($content, "\r\n") ? "\r\n" : "\n";

        foreach ($values as $key => $value) {
            $line = $key.'='.$this->format((string) $value);
            $count = 0;
            $content = preg_replace_callback(
                '/^'.preg_quote($key, '/').'=[^\r\n]*/m',
                fn () => $line,
                $content,
                -1,
                $count,
            );
            if ($count === 0) {
                if ($content !== '' && ! str_ends_with($content, "\n")) {
                    $content .= $eol;
                }
                $content .= $line.$eol;
            }
        }

        if (@file_put_contents($this->path, $content, LOCK_EX) === false) {
            throw new RuntimeException('.env yazılamadı.');
        }
    }

    public function get(string $key): ?string
    {
        $content = is_file($this->path) ? file_get_contents($this->path) : false;
        if ($content === false) {
            return null;
        }

        return Dotenv::parse($content)[$key] ?? null;
    }

    private function format(string $value): string
    {
        if (preg_match('/^[A-Za-z0-9_.\/:@,+-]*$/', $value)) {
            return $value;
        }

        return '"'.str_replace(['\\', '"', '$'], ['\\\\', '\\"', '\\$'], $value).'"';
    }
}
