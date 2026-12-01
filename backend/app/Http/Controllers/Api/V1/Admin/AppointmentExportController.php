<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AppointmentStatus;
use App\Http\Controllers\Controller;
use App\Services\Api\AdminPermissionService;
use App\Services\XlsxAppointmentExportService;
use Illuminate\Http\Request;
use Throwable;

final class AppointmentExportController extends Controller
{
    public function __construct(private readonly AdminPermissionService $permissions,private readonly XlsxAppointmentExportService $exports){}
    public function __invoke(Request $r)
    {
        $u=$r->user();if(!$u||!$u->isActive)return response()->json(['success'=>false,'error'=>'Oturum açmanız gerekiyor.'],401);if(!$this->permissions->allows($u,'appointments.export'))return response()->json(['success'=>false,'error'=>'Bu işlem için yetkiniz yok.'],403);$status=$r->query('status','ALL');if(!is_string($status)||($status!=='ALL'&&!AppointmentStatus::tryFrom($status)))return response()->json(['success'=>false,'error'=>'Geçersiz randevu durumu.'],400);$search=$r->query('q','');if(!is_string($search))return response()->json(['success'=>false,'error'=>'Geçersiz arama terimi.'],400);
        try{$file=$this->exports->create($status,mb_substr(trim($search),0,100));return response()->download($file['path'],$file['filename'],['Content-Type'=>'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Cache-Control'=>'no-store'])->deleteFileAfterSend(true);}catch(Throwable){return response()->json(['success'=>false,'error'=>'Excel dosyası oluşturulamadı.'],500);}
    }
}
