<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\FAQ;
use App\Services\Api\AdminPermissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class FaqController extends Controller
{
    public function __construct(private readonly AdminPermissionService $permissions) {}
    public function index(Request $r): JsonResponse { if (! $this->allowed($r, 'faq.view')) return $this->denied($r); return response()->json(['success'=>true,'faqs'=>FAQ::orderBy('sortOrder')->orderByDesc('createdAt')->get()]); }
    public function store(Request $r): JsonResponse
    {
        if (! $this->allowed($r,'faq.create')) return $this->denied($r);
        if (! $this->origin($r)) return $this->error('Geçersiz istek kaynağı.',403);
        $d=$r->json()->all(); if (!is_array($d)||array_is_list($d)) return $this->error('Geçersiz istek.',400);
        if (!is_string($d['question']??null)||trim($d['question'])===''||mb_strlen(trim($d['question']))>500||!is_string($d['answer']??null)||trim($d['answer'])===''||mb_strlen(trim($d['answer']))>10000) return $this->error('Soru ve cevap bilgileri geçersiz.',400);
        $order=array_key_exists('sortOrder',$d)?$d['sortOrder']:0; $published=array_key_exists('isPublished',$d)?$d['isPublished']:true; if (!is_int($order)||$order<0||$order>100000||!is_bool($published)) return $this->error('Yayın ve sıralama bilgileri geçersiz.',400);
        $faq=FAQ::create(['question'=>trim($d['question']),'answer'=>trim($d['answer']),'sortOrder'=>$order,'isPublished'=>$published]); return response()->json(['success'=>true,'faq'=>$faq],201);
    }
    public function update(Request $r,string $id): JsonResponse
    {
        if (! $this->allowed($r,'faq.edit')) return $this->denied($r); if (!$this->origin($r)) return $this->error('Geçersiz istek kaynağı.',403);
        $d=$r->json()->all(); if (!is_array($d)||array_is_list($d)||$d===[]) return $this->error('Güncellenecek alan bulunamadı.',400); $data=[];
        foreach(['question'=>500,'answer'=>10000] as $field=>$max) if(array_key_exists($field,$d)){if(!is_string($d[$field])||trim($d[$field])===''||mb_strlen(trim($d[$field]))>$max)return $this->error('SSS içeriği geçersiz.',400);$data[$field]=trim($d[$field]);}
        if(array_key_exists('sortOrder',$d)){if(!is_int($d['sortOrder'])||$d['sortOrder']<0||$d['sortOrder']>100000)return $this->error('Sıralama geçersiz.',400);$data['sortOrder']=$d['sortOrder'];}
        if(array_key_exists('isPublished',$d)){if(!is_bool($d['isPublished']))return $this->error('Yayın durumu geçersiz.',400);$data['isPublished']=$d['isPublished'];}
        if(!$data)return $this->error('Güncellenecek alan bulunamadı.',400); $faq=FAQ::find($id);if(!$faq)return $this->error('Soru bulunamadı.',404);$faq->update($data);return response()->json(['success'=>true,'faq'=>$faq->fresh()]);
    }
    public function destroy(Request $r,string $id): JsonResponse { if(!$this->allowed($r,'faq.delete'))return $this->denied($r);if(!$this->origin($r))return $this->error('Geçersiz istek kaynağı.',403);$faq=FAQ::find($id);if(!$faq)return $this->error('Soru bulunamadı.',404);$faq->delete();return response()->json(['success'=>true,'message'=>'Soru başarıyla silindi.']); }
    private function allowed(Request $r,string $p):bool{$u=$r->user();return $u!==null&&$u->isActive&&$this->permissions->allows($u,$p);}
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
