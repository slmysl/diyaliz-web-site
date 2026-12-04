<?php

namespace Tests\Feature;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\SiteSettings;
use App\Services\XlsxAppointmentExportService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;
use ZipArchive;

class AppointmentXlsxExportTest extends TestCase
{
    use DatabaseTransactions;

    public function test_export_builds_a_real_xlsx_archive_with_safe_inline_text_cells():void
    {
        Appointment::create(['fullName'=>'Synthetic Export Patient','phone'=>'05551234567','preferredDate'=>now()->toDateString(),'preferredTime'=>'10:30','status'=>AppointmentStatus::PENDING,'message'=>'=1+1']);
        SiteSettings::updateOrCreate(['id'=>'main'],['siteName'=>'Test Merkezi']);
        $file=app(XlsxAppointmentExportService::class)->create('ALL','Synthetic Export');
        try{$this->assertSame('test-merkezi-randevular.xlsx',$file['filename']);$zip=new ZipArchive();$this->assertTrue($zip->open($file['path'])===true);$sheet=$zip->getFromName('xl/worksheets/sheet1.xml');$zip->close();$this->assertIsString($sheet);$this->assertStringContainsString('Randevu Durumu',$sheet);$this->assertStringContainsString('Synthetic Export Patient',$sheet);$this->assertStringContainsString('=1+1',$sheet);$this->assertStringContainsString('inlineStr',$sheet);}finally{@unlink($file['path']);}
    }

    public function test_filename_falls_back_to_default_when_settings_row_is_absent():void
    {
        SiteSettings::where('id','main')->delete();
        $file=app(XlsxAppointmentExportService::class)->create('ALL','');
        try{$this->assertSame('diyaliz-merkezi-randevular.xlsx',$file['filename']);}finally{@unlink($file['path']);}
    }
}
