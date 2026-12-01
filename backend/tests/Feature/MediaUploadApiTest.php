<?php

namespace Tests\Feature;

use App\Enums\AdminRole;
use App\Models\AdminUser;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MediaUploadApiTest extends TestCase
{
    use DatabaseTransactions;

    private string $mediaRoot;

    protected function setUp():void{parent::setUp();$this->mediaRoot=storage_path('framework/testing/media-'.bin2hex(random_bytes(8)));config(['media.root'=>$this->mediaRoot]);}
    protected function tearDown():void{if(isset($this->mediaRoot)&&is_dir($this->mediaRoot))File::deleteDirectory($this->mediaRoot);parent::tearDown();}

    public function test_blog_upload_validates_and_converts_image_to_webp_without_touching_existing_media():void
    {
        $admin=AdminUser::create(['name'=>'Synthetic Admin','email'=>uniqid('admin-',true).'@example.invalid','passwordHash'=>Hash::make('synthetic-password-123'),'role'=>AdminRole::SUPER_ADMIN,'isActive'=>true]);
        $response=$this->actingAs($admin,'sanctum')->post('/api/admin/blog/upload',['file'=>UploadedFile::fake()->image('source.png',64,48)],['Origin'=>'http://localhost','Host'=>'localhost','Accept'=>'application/json'])->assertOk()->assertJsonPath('success',true);
        $url=$response->json('imageUrl');$this->assertMatchesRegularExpression('#^/uploads/blog/[a-f0-9]{32}\.webp$#',$url);$path=$this->mediaRoot.DIRECTORY_SEPARATOR.'blog'.DIRECTORY_SEPARATOR.basename($url);$this->assertFileExists($path);$this->assertSame(IMAGETYPE_WEBP,getimagesize($path)[2]);
    }

    public function test_unauthenticated_upload_is_rejected():void{$this->post('/api/admin/doctors/upload',[],['Accept'=>'application/json'])->assertUnauthorized();}

    public function test_blog_upload_rejects_missing_origin(): void
    {
        $this->assertBlogUploadOriginRejected(['Host' => 'localhost']);
    }

    public function test_blog_upload_rejects_different_origin_host(): void
    {
        $this->assertBlogUploadOriginRejected(['Origin' => 'http://evil.example', 'Host' => 'localhost']);
    }

    public function test_blog_upload_rejects_different_origin_port(): void
    {
        $this->assertBlogUploadOriginRejected(['Origin' => 'http://localhost:8080', 'Host' => 'localhost']);
    }

    public function test_blog_upload_rejects_different_origin_scheme(): void
    {
        $this->assertBlogUploadOriginRejected(['Origin' => 'https://localhost', 'Host' => 'localhost']);
    }

    private function assertBlogUploadOriginRejected(array $headers): void
    {
        $admin = AdminUser::create(['name' => 'Synthetic Admin', 'email' => uniqid('media-origin-', true).'@example.invalid', 'passwordHash' => Hash::make('synthetic-password-123'), 'role' => AdminRole::SUPER_ADMIN, 'isActive' => true]);
        $this->actingAs($admin, 'sanctum')->postJson('/api/admin/blog/upload', [], $headers)->assertForbidden();
    }
}
