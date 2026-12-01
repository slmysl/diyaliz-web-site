<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Doctor;
use App\Services\Api\AdminPermissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DoctorController extends Controller
{
    public function __construct(private readonly AdminPermissionService $permissions) {}
    public function index(Request $r):JsonResponse{if(!$this->allowed($r,'doctors.view'))return $this->denied($r);$rawQuery=$r->query('q','');if(!is_string($rawQuery))return $this->error('Geçersiz arama terimi.',400);$published=$r->query('published');if($published!==null&&!in_array($published,['true','false'],true))return $this->error('Geçersiz yayın filtresi.',400);$q=mb_substr(trim($rawQuery),0,100);$b=Doctor::query();if($q!=='')$b->where(fn($x)=>$x->where('name','like',"%$q%")->orWhere('title','like',"%$q%")->orWhere('specialty','like',"%$q%"));if($published==='true')$b->where('isPublished',true);if($published==='false')$b->where('isPublished',false);return response()->json(['success'=>true,'doctors'=>$b->orderBy('sortOrder')->orderByDesc('createdAt')->get()]);}
    public function store(Request $r):JsonResponse{if(!$this->allowed($r,'doctors.create'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$d=$r->json()->all();$v=$this->validate($d,false);if(isset($v['error']))return $this->error($v['error'],400);$doctor=Doctor::create($v['data']);return response()->json(['success'=>true,'doctor'=>$doctor],201);}
    public function update(Request $r,string $id):JsonResponse{if(!$this->allowed($r,'doctors.edit'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$d=$r->json()->all();$v=$this->validate($d,true);if(isset($v['error']))return $this->error($v['error'],400);$doctor=Doctor::find($id);if(!$doctor)return $this->error('Doktor bulunamadı.',404);$doctor->update($v['data']);return response()->json(['success'=>true,'doctor'=>$doctor->fresh()]);}
    public function destroy(Request $r,string $id):JsonResponse{if(!$this->allowed($r,'doctors.delete'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$doctor=Doctor::find($id);if(!$doctor)return $this->error('Doktor bulunamadı.',404);$doctor->delete();return response()->json(['success'=>true,'id'=>$id]);}
    private function validate(array $d, bool $partial): array
    {
        $out = [];
        foreach (['name' => 150, 'title' => 150] as $field => $max) {
            if (! $partial || array_key_exists($field, $d)) {
                if (! is_string($d[$field] ?? null) || trim($d[$field]) === '' || mb_strlen(trim($d[$field])) > $max) {
                    return ['error' => "$field geçersiz."];
                }
                $out[$field] = trim($d[$field]);
            }
        }

        foreach (['specialty' => 150, 'bio' => 10000, 'imageUrl' => 2000] as $field => $max) {
            if (! array_key_exists($field, $d)) continue;
            if ($d[$field] !== null && ! is_string($d[$field])) return ['error' => "$field geçersiz."];
            $value = is_string($d[$field]) ? trim($d[$field]) : '';
            if (mb_strlen($value) > $max) return ['error' => "$field çok uzun."];
            $out[$field] = $value !== '' ? $value : null;
        }

        if (isset($out['imageUrl']) && ! $this->validImageReference($out['imageUrl'])) {
            return ['error' => 'Fotoğraf adresi geçersiz.'];
        }
        if (array_key_exists('sortOrder', $d)) {
            if (! is_int($d['sortOrder']) || $d['sortOrder'] < 0 || $d['sortOrder'] > 100000) return ['error' => 'Sıralama geçersiz.'];
            $out['sortOrder'] = $d['sortOrder'];
        }
        if (array_key_exists('isPublished', $d)) {
            if (! is_bool($d['isPublished'])) return ['error' => 'Yayın durumu geçersiz.'];
            $out['isPublished'] = $d['isPublished'];
        }

        return $out ? ['data' => $out] : ['error' => 'Güncellenecek alan bulunamadı.'];
    }

    private function validImageReference(string $value): bool
    {
        if ($value === '') return true;
        if (str_starts_with($value, '/')) {
            return ! str_starts_with($value, '//') && ! str_contains($value, '\\') && ! preg_match('/[\x00-\x1F\x7F]/', $value);
        }
        $parts = parse_url($value);
        return is_array($parts)
            && in_array(strtolower((string) ($parts['scheme'] ?? '')), ['http', 'https'], true)
            && filter_var($value, FILTER_VALIDATE_URL) !== false;
    }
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
