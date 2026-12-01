<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

final class ContactMessageMail extends Mailable
{
    use Queueable, SerializesModels;

    /** @param array{fullName:string,phone:string,email:string,subject:string,message:string} $submission */
    public function __construct(public readonly array $submission) {}

    public function build(): self
    {
        $s=$this->submission;$rows=['Ad Soyad'=>$s['fullName'],'Telefon'=>$s['phone'],'E-posta'=>$s['email'],'Konu'=>$s['subject'],'Mesaj'=>$s['message']];$html='<table role="presentation" style="width:100%;border-collapse:collapse">';foreach($rows as $label=>$value)$html.='<tr><th align="left" style="padding:10px;border-bottom:1px solid #e2e8f0">'.e($label).'</th><td style="padding:10px;border-bottom:1px solid #e2e8f0;white-space:pre-wrap">'.e($value).'</td></tr>';$html.='</table>';
        return $this->subject('Yeni iletişim formu mesajı')->replyTo($s['email'],$s['fullName'])->html($html)->text(implode("\n",array_map(fn($k,$v)=>$k.': '.$v,array_keys($rows),array_values($rows))));
    }
}
