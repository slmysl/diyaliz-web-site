<?php

namespace App\Services;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Support\SiteBrand;
use Illuminate\Support\Str;
use ZipArchive;

final class XlsxAppointmentExportService
{
    private const HEADERS = ['Hasta Adı Soyadı','Telefon','E-posta','Tercih Edilen Tarih','Tercih Edilen Saat','Randevu Durumu','Hasta Mesajı','Yönetici Notu','Kayıt Tarihi','Son Güncelleme'];
    private const STATUS_LABELS = ['PENDING'=>'Bekliyor','CONFIRMED'=>'Onaylandı','REJECTED'=>'Reddedildi','CANCELLED'=>'İptal edildi','COMPLETED'=>'Tamamlandı'];

    /** @return array{path:string,filename:string} */
    public function create(?string $status, string $search): array
    {
        $query=Appointment::query()->orderByDesc('createdAt');if($status&&$status!=='ALL')$query->where('status',$status);if($search!=='')$query->where(fn($q)=>$q->where('fullName','like',"%$search%")->orWhere('phone','like',"%$search%"));$appointments=$query->get(['fullName','phone','email','preferredDate','preferredTime','message','status','adminNote','createdAt','updatedAt']);
        $rows=[self::HEADERS];foreach($appointments as $a){$rows[]=[$a->fullName,$a->phone,$a->email??'',$a->preferredDate?->format('d.m.Y')??'',$a->preferredTime,self::STATUS_LABELS[$a->status->value]??$a->status->value,$a->message??'',$a->adminNote??'',$a->createdAt?->format('d.m.Y')??'',$a->updatedAt?->format('d.m.Y')??''];}
        if(!class_exists(ZipArchive::class))throw new \RuntimeException('ZIP extension required for XLSX export.');$path=tempnam(sys_get_temp_dir(),'diyaliz-xlsx-');if($path===false)throw new \RuntimeException('Temporary export file could not be created.');$zip=new ZipArchive();
        if($zip->open($path,ZipArchive::CREATE|ZipArchive::OVERWRITE)!==true){@unlink($path);throw new \RuntimeException('XLSX archive could not be opened.');}
        $zip->addFromString('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
        $zip->addFromString('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
        $zip->addFromString('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Randevular" sheetId="1" r:id="rId1"/></sheets></workbook>');
        $zip->addFromString('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
        $sheet='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>';foreach([26,18,30,20,18,20,40,40,18,18]as$i=>$width)$sheet.='<col min="'.($i+1).'" max="'.($i+1).'" width="'.$width.'" customWidth="1"/>';$sheet.='</cols><sheetData>';
        foreach($rows as $ri=>$row){$rn=$ri+1;$sheet.='<row r="'.$rn.'">';foreach($row as $ci=>$value){$cell=$this->column($ci+1).$rn;$sheet.='<c r="'.$cell.'" t="inlineStr"><is><t xml:space="preserve">'.htmlspecialchars((string)$value,ENT_XML1|ENT_QUOTES,'UTF-8').'</t></is></c>';}$sheet.='</row>';}$sheet.='</sheetData></worksheet>';$zip->addFromString('xl/worksheets/sheet1.xml',$sheet);$zip->close();
        return ['path'=>$path,'filename'=>Str::slug(SiteBrand::get()['siteName']).'-randevular.xlsx'];
    }

    private function column(int $n):string{$s='';while($n>0){$r=($n-1)%26;$s=chr(65+$r).$s;$n=intdiv($n-1,26);}return $s;}
}
