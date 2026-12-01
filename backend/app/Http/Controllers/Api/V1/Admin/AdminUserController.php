<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AdminRole;
use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

final class AdminUserController extends Controller
{
    public function index(Request $r): JsonResponse
    {
        $u=$this->admin($r);if(!$u)return $this->error('Oturum bulunamadı.',401);
        if(!in_array($u->role,[AdminRole::SUPER_ADMIN,AdminRole::ADMIN],true))return $this->error('Bu işlem için Süper Yönetici yetkisi gerekiyor.',403);
        return response()->json(['success'=>true,'currentAdminId'=>$u->id,'admins'=>AdminUser::orderByDesc('createdAt')->get(['id','name','email','role','isActive','lastLoginAt','createdAt','updatedAt'])]);
    }
    public function store(Request $r): JsonResponse
    {
        $u=$this->admin($r);if(!$u||$u->role!==AdminRole::SUPER_ADMIN)return $this->error('Bu işlem için Süper Yönetici yetkisi gerekiyor.',$u?403:401);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);
        $d=$r->json()->all();
        if (! is_string($d['name'] ?? null) || ! is_string($d['email'] ?? null)
            || ! is_string($d['password'] ?? null) || ! is_string($d['role'] ?? null)) {
            return $this->error('Yönetici bilgileri geçersiz.',400);
        }
        $name=trim($d['name']);$email=mb_strtolower(trim($d['email']));$password=$d['password'];$role=AdminRole::tryFrom($d['role']);
        if(mb_strlen($name)<2||mb_strlen($name)>100||!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>190||!is_string($password)||strlen($password)<10||strlen($password)>200||!$role)return $this->error('Yönetici bilgileri geçersiz.',400);
        if(AdminUser::where('email',$email)->exists())return $this->error('Bu e-posta adresi zaten kayıtlı.',409);
        $admin=AdminUser::create(['name'=>$name,'email'=>$email,'passwordHash'=>Hash::make($password),'role'=>$role,'isActive'=>true]);
        return response()->json(['success'=>true,'admin'=>$admin->only(['id','name','email','role','isActive','lastLoginAt','createdAt','updatedAt'])],201);
    }
    public function update(Request $r,string $id):JsonResponse
    {
        $actor=$this->admin($r);if(!$actor||$actor->role!==AdminRole::SUPER_ADMIN)return $this->error('Bu işlem için Süper Yönetici yetkisi gerekiyor.',$actor?403:401);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);
        $target=AdminUser::find($id);if(!$target)return $this->error('Yönetici bulunamadı.',404);$d=$r->json()->all();$data=[];
        if(array_key_exists('name',$d)){if(!is_string($d['name'])||mb_strlen(trim($d['name']))<2||mb_strlen(trim($d['name']))>100)return $this->error('Ad soyad geçersiz.',400);$data['name']=trim($d['name']);}
        if(array_key_exists('email',$d)){if(!is_string($d['email'])||!filter_var(mb_strtolower(trim($d['email'])),FILTER_VALIDATE_EMAIL)||strlen($d['email'])>190)return $this->error('E-posta adresi geçersiz.',400);$email=mb_strtolower(trim($d['email']));if(AdminUser::where('email',$email)->where('id','!=',$id)->exists())return $this->error('Bu e-posta adresi zaten kayıtlı.',409);$data['email']=$email;}
        if(array_key_exists('role',$d)){if(!is_string($d['role'])||!($role=AdminRole::tryFrom($d['role'])))return $this->error('Yönetici rolü geçersiz.',400);$data['role']=$role;}
        if(array_key_exists('isActive',$d)){if(!is_bool($d['isActive']))return $this->error('Hesap durumu geçersiz.',400);$data['isActive']=$d['isActive'];}
        if(isset($d['password'])&&$d['password']!==''){if(!is_string($d['password'])||strlen($d['password'])<10||strlen($d['password'])>200)return $this->error('Yeni şifre geçersiz.',400);$data['passwordHash']=Hash::make($d['password']);}
        if($data===[])return $this->error('Güncellenecek bilgi bulunamadı.',400);
        if($target->id===$actor->id&&((isset($data['role'])&&$data['role']!==$target->role)||(array_key_exists('isActive',$data)&&$data['isActive']===false)))return $this->error('Kendi hesabınızın rolünü veya aktifliğini değiştiremezsiniz.',400);
        $nextRole=$data['role']??$target->role;$nextActive=$data['isActive']??$target->isActive;
        if($target->role===AdminRole::SUPER_ADMIN&&$target->isActive&&($nextRole!==AdminRole::SUPER_ADMIN||!$nextActive)){
            $ok=DB::transaction(function()use($target,$data,$nextRole,$nextActive){AdminUser::query()->lockForUpdate()->where('role',AdminRole::SUPER_ADMIN->value)->where('isActive',true)->count();$count=AdminUser::where('role',AdminRole::SUPER_ADMIN->value)->where('isActive',true)->count();if($count<=1)return false;$target->fill($data)->save();return true;});
            if(!$ok)return $this->error('Sistemde en az bir aktif Süper Yönetici bulunmalıdır.',400);
        }else{$target->fill($data)->save();}
        return response()->json(['success'=>true,'admin'=>$target->fresh()->only(['id','name','email','role','isActive','lastLoginAt','createdAt','updatedAt'])]);
    }
    public function destroy(Request $r,string $id):JsonResponse
    {
        $actor=$this->admin($r);if(!$actor||$actor->role!==AdminRole::SUPER_ADMIN)return $this->error('Bu işlem için Süper Yönetici yetkisi gerekiyor.',$actor?403:401);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);if($id===$actor->id)return $this->error('Kendi hesabınızı silemezsiniz.',403);
        $target=AdminUser::find($id);if(!$target)return $this->error('Yönetici bulunamadı.',404);
        if($target->role===AdminRole::SUPER_ADMIN&&$target->isActive){$deleted=DB::transaction(function()use($target){AdminUser::query()->lockForUpdate()->where('role',AdminRole::SUPER_ADMIN->value)->where('isActive',true)->count();if(AdminUser::where('role',AdminRole::SUPER_ADMIN->value)->where('isActive',true)->count()<=1)return false;$target->delete();return true;});if(!$deleted)return $this->error('Sistemde en az bir aktif Süper Yönetici bulunmalıdır.',400);}else{$target->delete();}
        return response()->json(['success'=>true,'message'=>'Yönetici silindi.']);
    }
    private function admin(Request $r):?AdminUser{$u=$r->user();return $u instanceof AdminUser&&$u->isActive?$u:null;}

    private function origin(Request $r): bool
    {
        $origin = $r->headers->get('Origin');
        $hostHeader = $r->headers->get('Host');

        if (! is_string($origin) || $origin === '' || trim($origin) !== $origin
            || ! is_string($hostHeader) || trim($hostHeader) === '') {
            return false;
        }

        try {
            $parts = parse_url($origin);
        } catch (\Throwable) {
            return false;
        }

        if (! is_array($parts)
            || ! isset($parts['scheme'], $parts['host'])
            || ! is_string($parts['scheme'])
            || ! is_string($parts['host'])
            || (array_key_exists('port', $parts) && ! is_int($parts['port']))
            || array_key_exists('user', $parts)
            || array_key_exists('pass', $parts)
            || array_key_exists('path', $parts)
            || array_key_exists('query', $parts)
            || array_key_exists('fragment', $parts)) {
            return false;
        }

        $originScheme = strtolower($parts['scheme']);
        if (! in_array($originScheme, ['http', 'https'], true)) {
            return false;
        }

        $requestScheme = strtolower($r->getScheme());
        if (! in_array($requestScheme, ['http', 'https'], true) || $originScheme !== $requestScheme) {
            return false;
        }

        try {
            // getHost()/getPort() honor forwarded values only for configured trusted proxies.
            $requestHost = $r->getHost();
            $requestPort = $r->getPort();
        } catch (\Throwable) {
            return false;
        }

        if ($requestHost === '' || strcasecmp($parts['host'], $requestHost) !== 0) {
            return false;
        }

        $defaultPort = $originScheme === 'https' ? 443 : 80;
        $originPort = $parts['port'] ?? $defaultPort;

        if (! is_int($originPort) || $originPort < 1 || $originPort > 65535) {
            return false;
        }

        if (! is_int($requestPort) && !(is_string($requestPort) && ctype_digit($requestPort))) {
            return false;
        }

        $requestPort = (int) $requestPort;
        if ($requestPort < 1 || $requestPort > 65535) {
            return false;
        }

        return $originPort === $requestPort;
    }

    private function error(string $e,int $s):JsonResponse{return response()->json(['success'=>false,'error'=>$e],$s);}
}
