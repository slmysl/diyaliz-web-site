<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AdminRole;
use App\Enums\BlogPostStatus;
use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\BlogPost;
use App\Services\Api\AdminPermissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

final class BlogController extends Controller
{
    public function __construct(private readonly AdminPermissionService $permissions) {}

    public function publicIndex(): JsonResponse
    {
        $posts=BlogPost::query()->where('status',BlogPostStatus::PUBLISHED)->orderByDesc('publishedAt')->orderByDesc('updatedAt')->get(['id','title','slug','excerpt','coverImage','status','publishedAt','createdAt','updatedAt','metaDescription']);
        return response()->json(['success'=>true,'posts'=>$posts])->header('Cache-Control','public, s-maxage=60, stale-while-revalidate=300');
    }

    public function publicShow(string $slug): JsonResponse
    {
        $post=BlogPost::query()->where('slug',$slug)->where('status',BlogPostStatus::PUBLISHED)->first(['id','title','slug','excerpt','content','coverImage','status','publishedAt','createdAt','updatedAt','metaDescription']);
        return $post?response()->json(['success'=>true,'post'=>$post])->header('Cache-Control','public, s-maxage=60, stale-while-revalidate=300'):$this->error('Blog yazısı bulunamadı.',404);
    }

    public function index(Request $r):JsonResponse
    {
        if(!$this->allowed($r,'blog.view'))return $this->denied($r);$rawQuery=$r->query('q','');if(!is_string($rawQuery))return $this->error('Geçersiz arama terimi.',400);$q=mb_substr(trim($rawQuery),0,100);$b=BlogPost::query();if($q!=='')$b->where(fn($x)=>$x->where('title','like',"%$q%")->orWhere('excerpt','like',"%$q%")->orWhere('content','like',"%$q%"));$status=$r->query('status');if($status!==null&&(!is_string($status)||!in_array($status,['DRAFT','PUBLISHED'],true)))return $this->error('Geçersiz blog durumu.',400);if($status!==null)$b->where('status',$status);return response()->json(['success'=>true,'posts'=>$b->orderByDesc('updatedAt')->get()]);
    }

    public function store(Request $r):JsonResponse
    {
        if(!$this->allowed($r,'blog.create'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$d=$r->json()->all();$v=$this->validate($d,false);if(isset($v['error']))return $this->error($v['error'],400);if($v['data']['status']===BlogPostStatus::PUBLISHED&&!$this->allowed($r,'blog.publish'))return $this->error('Blog yazısını yayınlama yetkiniz yok.',403);if(BlogPost::where('slug',$v['data']['slug'])->exists())return $this->error('Bu URL adresi zaten kullanılıyor.',409);$post=BlogPost::create($v['data']);return response()->json(['success'=>true,'post'=>$post],201);
    }

    public function update(Request $r,string $id):JsonResponse
    {
        if(!$this->allowed($r,'blog.edit'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$post=BlogPost::find($id);if(!$post)return $this->error('Blog yazısı bulunamadı.',404);$d=$r->json()->all();$v=$this->validate($d,true);if(isset($v['error']))return $this->error($v['error'],400);$data=$v['data'];if(isset($data['slug'])&&BlogPost::where('slug',$data['slug'])->where('id','!=',$post->id)->exists())return $this->error('Bu URL adresi başka bir blog yazısında kullanılıyor.',409);$next=$data['status']??$post->status;if(isset($data['status'])&&$next!==$post->status&&!$this->allowed($r,'blog.publish'))return $this->error('Blog yazısını yayınlama yetkiniz yok.',403);if(array_key_exists('status',$data))$data['publishedAt']=$next===BlogPostStatus::PUBLISHED?($post->status===BlogPostStatus::PUBLISHED?($post->publishedAt??now()):now()):null;$post->update($data);return response()->json(['success'=>true,'post'=>$post->fresh()]);
    }

    public function destroy(Request $r,string $id):JsonResponse
    {
        if(!$this->allowed($r,'blog.delete'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$post=BlogPost::find($id);if(!$post)return $this->error('Blog yazısı bulunamadı.',404);$post->delete();return response()->json(['success'=>true,'id'=>$id]);
    }

    private function validate(array $d,bool $partial):array
    {
        $out=[];if(!$partial||array_key_exists('title',$d)){if(!is_string($d['title']??null)||trim($d['title'])===''||mb_strlen(trim($d['title']))>200)return ['error'=>'Blog başlığı geçersiz.'];$out['title']=trim($d['title']);}
        if(!$partial||array_key_exists('content',$d)){if(!is_string($d['content']??null)||trim($d['content'])===''||mb_strlen($d['content'])>200000)return ['error'=>'Blog içeriği geçersiz.'];$out['content']=trim($d['content']);}
        if(!$partial||array_key_exists('slug',$d)){if(isset($d['slug'])&&!is_string($d['slug']))return ['error'=>'URL adresi geçersiz.'];$raw=trim((string)($d['slug']??$d['title']??''));$out['slug']=$this->slug($raw);if($out['slug']==='')return ['error'=>'Geçerli URL adresi oluşturulamadı.'];}
        foreach(['excerpt'=>500,'metaDescription'=>160,'coverImage'=>2000]as$field=>$max)if(array_key_exists($field,$d)||!$partial){$v=$d[$field]??null;if($v!==null&&!is_string($v))return ['error'=>"$field geçersiz."];$v=is_string($v)?trim($v):'';if(mb_strlen($v)>$max)return ['error'=>"$field çok uzun."];if($field==='coverImage'&&$v!==''&&!$this->validImageReference($v))return ['error'=>'Kapak görseli adresi geçersiz.'];$out[$field]=$v?:null;}
        if(array_key_exists('status',$d)||!$partial){if(array_key_exists('status',$d)&&!is_string($d['status']))return ['error'=>'Yayın durumu geçersiz.'];$status=BlogPostStatus::tryFrom($d['status']??'DRAFT');if(!$status)return ['error'=>'Yayın durumu geçersiz.'];$out['status']=$status;$out['publishedAt']=$status===BlogPostStatus::PUBLISHED?now():null;}
        if($partial&&$out===[])return ['error'=>'Güncellenecek alan bulunamadı.'];return ['data'=>$out];
    }

    private function validImageReference(string $value):bool{if(str_starts_with($value,'/'))return !str_starts_with($value,'//')&&!str_contains($value,'\\')&&!preg_match('/[\x00-\x1F\x7F]/',$value);$parts=parse_url($value);return is_array($parts)&&in_array(strtolower((string)($parts['scheme']??'')),['http','https'],true)&&filter_var($value,FILTER_VALIDATE_URL)!==false;}
    private function slug(string $value):string{$value=strtr(mb_strtolower($value,'UTF-8'),['ı'=>'i','İ'=>'i','ğ'=>'g','ü'=>'u','ş'=>'s','ö'=>'o','ç'=>'c']);return mb_substr(trim(preg_replace('/[^a-z0-9]+/','-',Str::ascii($value))??'','-'),0,180);}
    private function allowed(Request $r,string $permission):bool{$u=$r->user();return $u instanceof AdminUser&&$u->isActive&&$this->permissions->allows($u,$permission);}
    private function denied(Request $r):JsonResponse{return $this->error($r->user()?'Bu işlem için yetkiniz yok.':'Oturum açmanız gerekiyor.',$r->user()?403:401);}
    private function origin(Request $r): bool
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
