<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class PublicMediaController extends Controller
{
    private const CATEGORIES = ['blog', 'doctors', 'gallery', 'branding', 'pages'];

    private const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

    public function show(Request $request, string $category, string $filename): BinaryFileResponse
    {
        abort_unless(in_array($category, self::CATEGORIES, true), 404);
        abort_if($filename === '' || basename($filename) !== $filename || str_contains($filename, "\\"), 404);

        $root = realpath((string) config('media.root'));
        abort_if($root === false, 404);

        $path = realpath($root.DIRECTORY_SEPARATOR.$category.DIRECTORY_SEPARATOR.$filename);
        abort_if($path === false || ! str_starts_with($path, $root.DIRECTORY_SEPARATOR), 404);
        abort_unless(is_file($path) && is_readable($path), 404);

        $mime = mime_content_type($path);
        abort_unless(is_string($mime) && in_array($mime, self::MIME_TYPES, true), 404);

        return response()->file($path, [
            'Content-Type' => $mime,
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
