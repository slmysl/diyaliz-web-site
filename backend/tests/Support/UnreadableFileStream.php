<?php

namespace Tests\Support;

/**
 * Stream wrapper whose files look like regular files to is_file() but cannot be opened,
 * like a kurulum.json the web user has no read permission for.
 */
class UnreadableFileStream
{
    private const SCHEME = 'kurulumtest';

    /** @var resource|null */
    public $context;

    public static function register(): string
    {
        if (! in_array(self::SCHEME, stream_get_wrappers(), true)) {
            stream_wrapper_register(self::SCHEME, self::class);
        }

        return self::SCHEME.'://kurulum.json';
    }

    public static function unregister(): void
    {
        if (in_array(self::SCHEME, stream_get_wrappers(), true)) {
            stream_wrapper_unregister(self::SCHEME);
        }
    }

    public function url_stat(string $path, int $flags): array
    {
        $stat = [0, 0, 0100600, 1, 0, 0, 0, 64, 0, 0, 0, -1, -1];

        return $stat + [
            'dev' => 0, 'ino' => 0, 'mode' => 0100600, 'nlink' => 1, 'uid' => 0, 'gid' => 0, 'rdev' => 0,
            'size' => 64, 'atime' => 0, 'mtime' => 0, 'ctime' => 0, 'blksize' => -1, 'blocks' => -1,
        ];
    }

    public function stream_open(string $path, string $mode, int $options, ?string &$openedPath): bool
    {
        return false;
    }
}
