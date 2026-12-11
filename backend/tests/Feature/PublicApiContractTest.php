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

    public function test_public_appointment_stores_time_and_note_sent_by_the_site_form(): void
    {
        $payload = ['fullName' => 'Synthetic Form Patient', 'email' => '', 'preferredTime' => '09:05', 'message' => 'Synthetic form note']
            + $this->validAppointmentPayload();

        $this->postJson('/api/appointments', $payload, ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertCreated()
            ->assertJsonPath('success', true);

        $appointment = Appointment::query()->where('fullName', 'Synthetic Form Patient')->firstOrFail();
        $this->assertSame('PENDING', $appointment->status->value);
        $this->assertSame('09:05', $appointment->preferredTime);
        $this->assertSame('Synthetic form note', $appointment->message);
    }

    public function test_public_appointment_accepts_request_without_note(): void
    {
        // The site form omits "message" when the note is blank; the API rejects an empty string.
        $payload = ['fullName' => 'Synthetic Noteless Patient'] + $this->validAppointmentPayload();

        $this->postJson('/api/appointments', $payload, ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertCreated();

        $appointment = Appointment::query()->where('fullName', 'Synthetic Noteless Patient')->firstOrFail();
        $this->assertSame('PENDING', $appointment->status->value);
        $this->assertNull($appointment->message);
    }

    public function test_public_appointment_accepts_request_without_time(): void
    {
        // The site form only asks for the day; the time is agreed by phone.
        $payload = ['fullName' => 'Synthetic Timeless Patient', 'message' => 'Synthetic form note'] + $this->validAppointmentPayload();
        unset($payload['preferredTime']);

        $this->postJson('/api/appointments', $payload, ['Origin' => 'http://localhost', 'Host' => 'localhost'])
            ->assertCreated()
            ->assertJsonPath('success', true);

        $appointment = Appointment::query()->where('fullName', 'Synthetic Timeless Patient')->firstOrFail();
        $this->assertSame('PENDING', $appointment->status->value);
        $this->assertSame($payload['preferredDate'], $appointment->preferredDate->format('Y-m-d'));
        $this->assertSame('', $appointment->preferredTime);
        $this->assertSame('Synthetic form note', $appointment->message);
    }

    public function test_public_appointment_rejects_invalid_time(): void
    {
        foreach (['9:05', '24:00', '09:60', '09:05:00', 905] as $time) {
            $this->postJson('/api/appointments', ['preferredTime' => $time] + $this->validAppointmentPayload(), ['Origin' => 'http://localhost', 'Host' => 'localhost'])
                ->assertBadRequest()
                ->assertJsonPath('success', false)
                ->assertJsonPath('error', 'Lütfen geçerli bir saat seçin.');
        }
        $this->assertSame(0, Appointment::query()->where('fullName', 'Synthetic Patient')->count());
    }

    public function test_appointment_page_form_sends_the_fields_the_api_reads(): void
    {
        $html = $this->get('/randevu-al')->assertOk()->getContent();

        $this->assertMatchesRegularExpression('/<input type="date" name="preferredDate" required/', $html);
        $this->assertStringNotContainsString('name="preferredTime"', $html);
        $this->assertMatchesRegularExpression('/<textarea name="message"[^>]*maxlength="1000"/', $html);
        $this->assertStringNotContainsString('name="notes"', $html);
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
