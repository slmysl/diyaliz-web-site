<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Mail\ContactMessageMail;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Throwable;

final class ContactController extends Controller
{
    public function store(Request $r):JsonResponse
    {
        $origin=$r->header('Origin');if($origin&&parse_url($origin,PHP_URL_HOST)!==$r->getHost())return $this->error('Geçersiz istek kaynağı.',403);if(!str_contains(strtolower((string)$r->header('Content-Type')),'application/json'))return $this->error('İstek biçimi desteklenmiyor.',415);$length=(int)$r->header('Content-Length',0);if($length>12288)return $this->error('İstek boyutu izin verilen sınırı aşıyor.',413);
        $client=(string)($r->ip()?:'unknown-client');$key='contact:'.$client;if(RateLimiter::tooManyAttempts($key,1))return response()->json(['success'=>false,'message'=>'Çok sık istek gönderildi. Lütfen daha sonra tekrar deneyin.'],429,['Retry-After'=>(string)RateLimiter::availableIn($key)]);RateLimiter::hit($key,900);
        $d=$r->json()->all();if(!is_array($d)||array_is_list($d))return $this->error('Geçerli JSON biçiminde form bilgisi gönderin.',400);$errors=[];$fields=['fullName'=>'fullName','phone'=>'phone','email'=>'email','subject'=>'subject','message'=>'message','website'=>'website'];foreach($fields as $field=>$errorKey){if(array_key_exists($field,$d)&&$d[$field]!==null&&!is_string($d[$field]))$errors[$errorKey]='Bu alanın biçimi geçersiz.';}$name=is_string($d['fullName']??null)?trim($d['fullName']):'';$phone=is_string($d['phone']??null)?trim($d['phone']):'';$email=is_string($d['email']??null)?trim($d['email']):'';$subject=is_string($d['subject']??null)?trim($d['subject']):'';$message=is_string($d['message']??null)?trim($d['message']):'';$website=is_string($d['website']??null)?trim($d['website']):'';$consent=in_array($d['kvkkConsent']??null,[true,'true'],true);
        if(mb_strlen($name)<2||mb_strlen($name)>120)$errors['fullName']='Ad soyad 2-120 karakter arasında olmalıdır.';$digits=preg_replace('/\D/u','',$phone)??'';if(strlen($phone)>25||strlen($digits)<10||strlen($digits)>15)$errors['phone']='Geçerli bir telefon numarası girin.';if(strlen($email)>254||!filter_var($email,FILTER_VALIDATE_EMAIL)||preg_match('/[\r\n]/',$email))$errors['email']='Geçerli bir e-posta adresi girin.';if(mb_strlen($subject)<2||mb_strlen($subject)>120||preg_match('/[\r\n\x00-\x1f\x7f]/',$subject))$errors['subject']='Konu 2-120 karakter olmalı ve satır sonu içermemelidir.';if(mb_strlen($message)<10||mb_strlen($message)>4000)$errors['message']='Mesaj 10-4000 karakter arasında olmalıdır.';if(!$consent)$errors['kvkkConsent']='Devam etmek için bilgilendirmeyi onaylayın.';if($errors)return response()->json(['success'=>false,'message'=>'Lütfen formdaki alanları kontrol edin.','fieldErrors'=>$errors],400);
        if($website!=='')return response()->json(['success'=>true,'message'=>'Mesajınız alındı.'],202);
        $to=config('services.contact_email');$mailer=config('mail.default');$smtp=config('mail.mailers.smtp');if(!is_string($to)||$to===''||$mailer!=='smtp'||empty($smtp['host'])||empty($smtp['port'])||empty(config('mail.from.address')))return $this->error('İletişim formu şu anda kullanılamıyor. Lütfen telefon veya e-posta yoluyla bize ulaşın.',503);
        try{Mail::to($to)->send(new ContactMessageMail(['fullName'=>$name,'phone'=>$phone,'email'=>$email,'subject'=>$subject,'message'=>$message]));}catch(Throwable){return $this->error('Mesajınız şu anda gönderilemedi. Lütfen daha sonra tekrar deneyin.',502);}
        return response()->json(['success'=>true,'message'=>'Mesajınız başarıyla gönderildi.']);
    }
    private function error(string $message,int $status):JsonResponse{return response()->json(['success'=>false,'message'=>$message],$status);}
}
