<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Services\Api\AdminPermissionService;
use App\Services\MediaUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Throwable;

final class MediaUploadController extends Controller
{
    public function __construct(private readonly AdminPermissionService $permissions, private readonly MediaUploadService $uploads) {}
    public function blog(Request $r):JsonResponse{return $this->upload($r,'blog','blog.upload');}
    public function doctor(Request $r):JsonResponse{return $this->upload($r,'doctors','doctors.upload');}
    public function gallery(Request $r):JsonResponse{return $this->upload($r,'gallery','gallery.upload');}
    public function branding(Request $r):JsonResponse{return $this->upload($r,'branding','site-settings.upload');}
    public function pages(Request $r):JsonResponse{return $this->upload($r,'pages','pages.upload');}
    private function upload(Request $r,string $category,string $permission):JsonResponse
    {
        $admin=$r->user();if(!$admin instanceof AdminUser||!$admin->isActive)return $this->error('Oturum açmanız gerekiyor.',401);if(!$this->permissions->allows($admin,$permission))return $this->error('Bu işlem için yetkiniz yok.',403);if(!$this->originAllowed($r))return $this->error('Geçersiz istek kaynağı.',403);$file=$r->file('file');if(!$file)return $this->error('Görsel dosyası gereklidir.',400);
        try{$stored=$this->uploads->store($file,$category);return response()->json(['success'=>true,'imageUrl'=>$stored['imageUrl']]);}catch(RuntimeException $e){return $this->error($e->getMessage(),400);}catch(Throwable $e){report($e);return $this->error('Görsel yüklenemedi.',500);}
    }
    private function originAllowed(Request $r): bool
    {
        $origin = $r->headers->get('Origin');
        $hostHeader = $r->headers->get('Host');
        if (! is_string($origin) || $origin === '' || trim($origin) !== $origin
            || ! is_string($hostHeader) || trim($hostHeader) === '') return false;
        try { $parts = parse_url($origin); } catch (\Throwable) { return false; }
        if (! is_array($parts) || ! isset($parts['scheme'], $parts['host'])
            || ! is_string($parts['scheme']) || ! is_string($parts['host'])
            || (array_key_exists('port', $parts) && ! is_int($parts['port']))
            || array_key_exists('user', $parts) || array_key_exists('pass', $parts)
            || array_key_exists('path', $parts) || array_key_exists('query', $parts)
            || array_key_exists('fragment', $parts)) return false;
        $originScheme = strtolower($parts['scheme']); $requestScheme = strtolower($r->getScheme());
        if (! in_array($originScheme, ['http', 'https'], true)
            || ! in_array($requestScheme, ['http', 'https'], true) || $originScheme !== $requestScheme) return false;
        try { $requestHost = $r->getHost(); $requestPort = $r->getPort(); } catch (\Throwable) { return false; }
        if ($requestHost === '' || strcasecmp($parts['host'], $requestHost) !== 0) return false;
        $originPort = $parts['port'] ?? ($originScheme === 'https' ? 443 : 80);
        if (! is_int($originPort) || $originPort < 1 || $originPort > 65535
            || (! is_int($requestPort) && !(is_string($requestPort) && ctype_digit($requestPort)))) return false;
        $requestPort = (int) $requestPort;
        return $requestPort >= 1 && $requestPort <= 65535 && $originPort === $requestPort;
    }
    private function error(string $message,int $status):JsonResponse{return response()->json(['success'=>false,'error'=>$message],$status);}
}
