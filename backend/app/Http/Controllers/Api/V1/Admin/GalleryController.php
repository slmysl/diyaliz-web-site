<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryImage;
use App\Services\Api\AdminPermissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class GalleryController extends Controller
{
    public function __construct(private readonly AdminPermissionService $permissions) {}
    public function index(Request $r):JsonResponse{if(!$this->allowed($r,'gallery.view'))return $this->denied($r);return response()->json(['success'=>true,'images'=>GalleryImage::orderBy('sortOrder')->orderByDesc('createdAt')->get()]);}
    public function store(Request $r):JsonResponse{if(!$this->allowed($r,'gallery.create'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$d=$r->json()->all();$v=$this->validate($d);if(isset($v['error']))return $this->error($v['error'],400);$image=GalleryImage::create($v['data']);return response()->json(['success'=>true,'image'=>$image],201);}
    public function update(Request $r,string $id):JsonResponse{if(!$this->allowed($r,'gallery.edit'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$d=$r->json()->all();$v=$this->validate($d);if(isset($v['error']))return $this->error($v['error'],400);$image=GalleryImage::find($id);if(!$image)return $this->error('Görsel bulunamadı.',404);$image->update($v['data']);return response()->json(['success'=>true,'image'=>$image->fresh()]);}
    public function destroy(Request $r,string $id):JsonResponse{if(!$this->allowed($r,'gallery.delete'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$image=GalleryImage::find($id);if(!$image)return $this->error('Görsel bulunamadı.',404);$image->delete();return response()->json(['success'=>true,'message'=>'Görsel silindi. Medya dosyası korundu.']);}
    private function validate(array $d):array{if(!is_string($d['title']??null)||trim($d['title'])===''||mb_strlen(trim($d['title']))>200)return ['error'=>'Görsel başlığı geçersiz.'];$url=$d['imageUrl']??null;if(!is_string($url)||!str_starts_with($url,'/uploads/gallery/')||str_contains($url,'..')||str_contains($url,'\\')||strlen($url)>2000)return ['error'=>'Görsel adresi geçersiz.'];$desc=$d['description']??'';$alt=$d['altText']??'';$order=array_key_exists('sortOrder',$d)?$d['sortOrder']:0;$published=array_key_exists('isPublished',$d)?$d['isPublished']:true;if(($desc!==null&&!is_string($desc))||($alt!==null&&!is_string($alt))||mb_strlen(is_string($desc)?$desc:'')>500||mb_strlen(is_string($alt)?$alt:'')>250||!is_int($order)||$order<0||$order>100000||!is_bool($published))return ['error'=>'Görsel alanları geçersiz.'];return ['data'=>['title'=>trim($d['title']),'imageUrl'=>$url,'description'=>is_string($desc)?(trim($desc)?:null):null,'altText'=>is_string($alt)?(trim($alt)?:null):null,'sortOrder'=>$order,'isPublished'=>$published]];}
    private function allowed(Request $r,string $p):bool{$u=$r->user();return $u!==null&&$u->isActive&&$this->permissions->allows($u,$p);}private function denied(Request $r):JsonResponse{return $this->error($r->user()?'Bu işlem için yetkiniz yok.':'Oturum açmanız gerekiyor.',$r->user()?403:401);}
    private function origin(Request $r): bool
    {
        $origin = $r->headers->get('Origin'); $hostHeader = $r->headers->get('Host');
        if (! is_string($origin) || $origin === '' || trim($origin) !== $origin || ! is_string($hostHeader) || trim($hostHeader) === '') return false;
        try { $parts = parse_url($origin); } catch (\Throwable) { return false; }
        if (! is_array($parts) || ! isset($parts['scheme'], $parts['host']) || ! is_string($parts['scheme']) || ! is_string($parts['host'])
            || (array_key_exists('port', $parts) && ! is_int($parts['port'])) || array_key_exists('user', $parts) || array_key_exists('pass', $parts)
            || array_key_exists('path', $parts) || array_key_exists('query', $parts) || array_key_exists('fragment', $parts)) return false;
        $originScheme = strtolower($parts['scheme']); $requestScheme = strtolower($r->getScheme());
        if (! in_array($originScheme, ['http', 'https'], true) || ! in_array($requestScheme, ['http', 'https'], true) || $originScheme !== $requestScheme) return false;
        try { $requestHost = $r->getHost(); $requestPort = $r->getPort(); } catch (\Throwable) { return false; }
        if ($requestHost === '' || strcasecmp($parts['host'], $requestHost) !== 0) return false;
        $originPort = $parts['port'] ?? ($originScheme === 'https' ? 443 : 80);
        if (! is_int($originPort) || $originPort < 1 || $originPort > 65535 || (! is_int($requestPort) && !(is_string($requestPort) && ctype_digit($requestPort)))) return false;
        $requestPort = (int) $requestPort;
        return $requestPort >= 1 && $requestPort <= 65535 && $originPort === $requestPort;
    }
    private function error(string $e,int $s):JsonResponse{return response()->json(['success'=>false,'error'=>$e],$s);}
}
