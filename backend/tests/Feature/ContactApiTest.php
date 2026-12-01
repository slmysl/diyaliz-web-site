<?php

namespace Tests\Feature;

use App\Mail\ContactMessageMail;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class ContactApiTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp():void{parent::setUp();RateLimiter::clear('contact:127.0.0.1');config(['services.contact_email'=>'contact@example.invalid','mail.default'=>'smtp','mail.mailers.smtp.host'=>'smtp.example.invalid','mail.mailers.smtp.port'=>587,'mail.from.address'=>'noreply@example.invalid']);}

    public function test_valid_contact_is_sent_as_laravel_mailable():void
    {
        Mail::fake();$this->postJson('/api/contact',['fullName'=>'Synthetic Patient','phone'=>'05551234567','email'=>'patient@example.invalid','subject'=>'Question','message'=>'A sufficiently long synthetic message.','kvkkConsent'=>true,'website'=>''])->assertOk()->assertJsonPath('success',true);Mail::assertSent(ContactMessageMail::class,fn($mail)=>$mail->submission['email']==='patient@example.invalid');
    }

    public function test_honeypot_submission_is_accepted_without_sending_mail():void
    {
        Mail::fake();$this->postJson('/api/contact',['fullName'=>'Synthetic Patient','phone'=>'05551234567','email'=>'patient@example.invalid','subject'=>'Question','message'=>'A sufficiently long synthetic message.','kvkkConsent'=>true,'website'=>'filled'])->assertAccepted();Mail::assertNothingSent();
    }

    public function test_contact_rejects_non_string_fields_without_sending_mail(): void
    {
        Mail::fake();
        $this->postJson('/api/contact', [
            'fullName' => ['Synthetic', 'Patient'],
            'phone' => '05551234567',
            'email' => 'patient@example.invalid',
            'subject' => 'Question',
            'message' => 'A sufficiently long synthetic message.',
            'kvkkConsent' => true,
        ])->assertBadRequest()->assertJsonPath('success', false)
            ->assertJsonStructure(['fieldErrors' => ['fullName']]);
        Mail::assertNothingSent();
    }

    public function test_contact_rate_limit_does_not_trust_unverified_client_ip_headers(): void
    {
        Mail::fake();
        $payload = [
            'fullName' => 'Synthetic Patient',
            'phone' => '05551234567',
            'email' => 'patient@example.invalid',
            'subject' => 'Question',
            'message' => 'A sufficiently long synthetic message.',
            'kvkkConsent' => true,
        ];

        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.40'])
            ->postJson('/api/contact', $payload, ['X-Real-IP' => '198.51.100.10', 'X-Forwarded-For' => '198.51.100.10'])
            ->assertOk();
        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.40'])
            ->postJson('/api/contact', $payload, ['X-Real-IP' => '203.0.113.20', 'X-Forwarded-For' => '203.0.113.20'])
            ->assertTooManyRequests();
    }

    public function test_trusted_next_proxy_forwarded_client_ips_receive_separate_contact_rate_limits(): void
    {
        Mail::fake();
        RateLimiter::clear('contact:198.51.100.10');
        RateLimiter::clear('contact:203.0.113.20');
        $payload = [
            'fullName' => 'Synthetic Patient',
            'phone' => '05551234567',
            'email' => 'patient@example.invalid',
            'subject' => 'Question',
            'message' => 'A sufficiently long synthetic message.',
            'kvkkConsent' => true,
        ];

        $this->withServerVariables(['REMOTE_ADDR' => '127.0.0.1'])
            ->postJson('/api/contact', $payload, ['X-Forwarded-For' => '198.51.100.10'])
            ->assertOk();
        $this->withServerVariables(['REMOTE_ADDR' => '127.0.0.1'])
            ->postJson('/api/contact', $payload, ['X-Forwarded-For' => '203.0.113.20'])
            ->assertOk();
    }
}
