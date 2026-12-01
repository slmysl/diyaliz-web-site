<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\FAQ;
use App\Models\GalleryImage;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class PublicApiContractTest extends TestCase
{
    use DatabaseTransactions;

    public function test_public_faq_returns_only_published_rows_in_display_order(): void
    {
        FAQ::create(['question' => 'Later', 'answer' => 'Answer', 'sortOrder' => 2, 'isPublished' => true]);
        FAQ::create(['question' => 'Hidden', 'answer' => 'Answer', 'sortOrder' => 0, 'isPublished' => false]);
        FAQ::create(['question' => 'First', 'answer' => 'Answer', 'sortOrder' => 1, 'isPublished' => true]);

        $this->getJson('/api/faq')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('faqs.0.question', 'First')
            ->assertJsonPath('faqs.1.question', 'Later')
            ->assertJsonCount(2, 'faqs');
    }

    public function test_public_gallery_returns_only_published_rows_in_display_order(): void
    {
        GalleryImage::create(['title' => 'Second', 'imageUrl' => '/uploads/gallery/second.webp', 'sortOrder' => 2, 'isPublished' => true]);
        GalleryImage::create(['title' => 'Hidden', 'imageUrl' => '/uploads/gallery/hidden.webp', 'sortOrder' => 0, 'isPublished' => false]);
        GalleryImage::create(['title' => 'First', 'imageUrl' => '/uploads/gallery/first.webp', 'sortOrder' => 1, 'isPublished' => true]);

        $this->getJson('/api/gallery')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('images.0.title', 'First')
            ->assertJsonPath('images.1.title', 'Second')
            ->assertJsonCount(2, 'images');
    }

    public function test_public_appointment_request_creates_pending_request(): void
    {
        $response = $this->postJson('/api/appointments', [
            'fullName' => 'Synthetic Patient',
            'phone' => '+90 555 123 45 67',
            'email' => 'patient@example.invalid',
            'preferredDate' => now()->toDateString(),
            'preferredTime' => '10:30',
            'message' => 'Synthetic request',
        ], ['Origin' => 'HTTP://LOCALHOST', 'Host' => 'localhost']);

        $response->assertCreated()->assertJsonPath('success', true);
        $appointment = Appointment::query()->where('fullName', 'Synthetic Patient')->firstOrFail();
        $this->assertSame('PENDING', $appointment->status->value);
        $this->assertSame('10:30', $appointment->preferredTime);
    }

    public function test_public_appointment_rejects_past_dates(): void
    {
        $this->postJson('/api/appointments', [
            'fullName' => 'Synthetic Patient',
            'phone' => '05551234567',
            'preferredDate' => now()->subDay()->toDateString(),
            'preferredTime' => '10:30',
        ], ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertBadRequest()
            ->assertJsonPath('success', false);
    }

    public function test_public_appointment_rejects_missing_origin(): void
    {
        $this->postJson('/api/appointments', $this->validAppointmentPayload(), ['Host' => 'localhost'])
            ->assertForbidden()
            ->assertJsonPath('success', false);
    }

    public function test_public_appointment_rejects_malformed_origin(): void
    {
        $this->assertAppointmentOriginRejected('not-an-origin');
        $this->assertAppointmentOriginRejected('http://localhost/path');
        $this->assertAppointmentOriginRejected('http://localhost:');
    }

    public function test_public_appointment_rejects_different_origin_host(): void
    {
        $this->assertAppointmentOriginRejected('http://other.example');
    }

    public function test_public_appointment_rejects_different_origin_port(): void
    {
        $this->assertAppointmentOriginRejected('http://localhost:8080');
    }

    public function test_public_appointment_rejects_different_origin_scheme(): void
    {
        $this->assertAppointmentOriginRejected('https://localhost');
    }

    private function assertAppointmentOriginRejected(string $origin): void
    {
        $this->postJson('/api/appointments', $this->validAppointmentPayload(), [
            'Origin' => $origin,
            'Host' => 'localhost',
        ])->assertForbidden()->assertJsonPath('success', false);
    }

    /** @return array<string, string> */
    private function validAppointmentPayload(): array
    {
        return [
            'fullName' => 'Synthetic Patient',
            'phone' => '05551234567',
            'preferredDate' => now()->addDay()->toDateString(),
            'preferredTime' => '10:30',
        ];
    }
}
