<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\File;
use Tests\TestCase;

class PublicMediaServingTest extends TestCase
{
    public function test_existing_upload_url_can_serve_a_file_from_the_shared_media_root(): void
    {
        $root = sys_get_temp_dir().DIRECTORY_SEPARATOR.'afyon-media-serve-'.bin2hex(random_bytes(8));
        File::ensureDirectoryExists($root.DIRECTORY_SEPARATOR.'blog');
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', true);
        File::put($root.DIRECTORY_SEPARATOR.'blog'.DIRECTORY_SEPARATOR.'synthetic.png', $png);
        config(['media.root' => $root]);

        try {
            $response = $this->get('/uploads/blog/synthetic.png')->assertOk()->assertHeader('Content-Type', 'image/png');
            $cacheControl = (string) $response->headers->get('Cache-Control');
            $this->assertStringContainsString('public', $cacheControl);
            $this->assertStringContainsString('max-age=31536000', $cacheControl);
            $this->assertStringContainsString('immutable', $cacheControl);
        } finally {
            File::deleteDirectory($root);
        }
    }

    public function test_media_route_rejects_path_traversal_and_unknown_categories(): void
    {
        $this->get('/uploads/unknown/synthetic.webp')->assertNotFound();
        $this->get('/uploads/blog/%2e%2e%2f.env')->assertNotFound();
    }
}
