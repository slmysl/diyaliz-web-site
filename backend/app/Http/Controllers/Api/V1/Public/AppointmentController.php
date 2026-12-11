<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Services\Api\AppointmentService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

final class AppointmentController extends Controller
{
    public function __construct(private readonly AppointmentService $appointments)
    {
    }

    public function store(Request $request): JsonResponse
    {
        if (! $this->hasAllowedOrigin($request)) {
            return $this->error('Geçersiz istek kaynağı.', 403);
        }
        if (! str_contains(strtolower((string) $request->header('Content-Type')), 'application/json')) {
            return $this->error('İstek biçimi desteklenmiyor.', 415);
        }

        try {
            $data = $request->json()->all();
        } catch (Throwable) {
            return $this->error('Geçersiz form bilgileri.', 400);
        }
        if (! is_array($data) || array_is_list($data)) {
            return $this->error('Geçersiz form bilgileri.', 400);
        }

        $fullName = is_string($data['fullName'] ?? null) ? trim($data['fullName']) : '';
        $phone = is_string($data['phone'] ?? null) ? trim($data['phone']) : '';
        $preferredDate = is_string($data['preferredDate'] ?? null) ? $data['preferredDate'] : '';
        $preferredTime = is_string($data['preferredTime'] ?? null) ? $data['preferredTime'] : '';
        $message = is_string($data['message'] ?? null) ? trim($data['message']) : '';

        if (mb_strlen($fullName) < 2 || mb_strlen($fullName) > 120) {
            return $this->error('Lütfen adınızı ve soyadınızı kontrol edin.', 400);
        }
        $digits = preg_replace('/\D/u', '', $phone) ?? '';
        if (mb_strlen($phone) > 25 || mb_strlen($digits) < 10 || mb_strlen($digits) > 15) {
            return $this->error('Lütfen geçerli bir telefon numarası girin.', 400);
        }
        if (array_key_exists('email', $data) && $data['email'] !== null && ! is_string($data['email'])) {
            return $this->error('E-posta adresi geçersiz.', 400);
        }
        $email = is_string($data['email'] ?? null) ? trim($data['email']) : '';
        if (mb_strlen($email) > 254 || ($email !== '' && ! filter_var($email, FILTER_VALIDATE_EMAIL))) {
            return $this->error('Geçerli bir e-posta adresi girin.', 400);
        }
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $preferredDate)) {
            return $this->error('Lütfen geçerli bir tarih seçin.', 400);
        }
        try {
            $date = CarbonImmutable::createFromFormat('!Y-m-d', $preferredDate, 'UTC');
            if (! $date || $date->format('Y-m-d') !== $preferredDate) {
                return $this->error('Seçilen tarih geçerli değil.', 400);
            }
        } catch (Throwable) {
            return $this->error('Seçilen tarih geçerli değil.', 400);
        }
        if ($preferredDate < now('UTC')->toDateString()) {
            return $this->error('Geçmiş bir tarih için talep oluşturamazsınız.', 400);
        }
        // Saat isteğe bağlıdır: site formu yalnızca gün sorar, saat telefonda netleştirilir.
        if (array_key_exists('preferredTime', $data) && $data['preferredTime'] !== null && ! is_string($data['preferredTime'])) {
            return $this->error('Lütfen geçerli bir saat seçin.', 400);
        }
        if ($preferredTime !== '' && ! preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $preferredTime)) {
            return $this->error('Lütfen geçerli bir saat seçin.', 400);
        }
        if (array_key_exists('message', $data) && ! is_string($data['message'])) {
            return $this->error('Not alanı geçersiz.', 400);
        }
        if (mb_strlen($message) > 1000) {
            return $this->error('Not alanı en fazla 1000 karakter olabilir.', 400);
        }

        try {
            $appointment = $this->appointments->createPublic([
                'fullName' => $fullName,
                'phone' => $phone,
                'email' => $email !== '' ? $email : null,
                'preferredDate' => $date,
                'preferredTime' => $preferredTime,
                'message' => $message !== '' ? $message : null,
            ]);
        } catch (Throwable) {
            return $this->error('Talebiniz şu anda kaydedilemedi. Lütfen daha sonra tekrar deneyin.', 500);
        }

        return response()->json(['success' => true, 'id' => $appointment->id], 201);
    }

    private function hasAllowedOrigin(Request $request): bool
    {
        $origin = $request->header('Origin');
        $host = $request->header('Host');
        if (! is_string($origin) || trim($origin) === '' || trim($origin) !== $origin
            || ! is_string($host) || trim($host) === '' || trim($host) !== $host) {
            return false;
        }

        try {
            $parts = parse_url($origin);
            if (! is_array($parts)
                || ! isset($parts['scheme'], $parts['host'])
                || array_key_exists('user', $parts)
                || array_key_exists('pass', $parts)
                || array_key_exists('path', $parts)
                || array_key_exists('query', $parts)
                || array_key_exists('fragment', $parts)) {
                return false;
            }

            $originScheme = strtolower((string) $parts['scheme']);
            $requestScheme = strtolower($request->getScheme());
            if (! in_array($originScheme, ['http', 'https'], true)
                || ! in_array($requestScheme, ['http', 'https'], true)
                || $originScheme !== $requestScheme) {
                return false;
            }

            $originHost = (string) $parts['host'];
            if ($originHost === '' || str_contains($originHost, '\\')) {
                return false;
            }

            $authority = substr($origin, strpos($origin, '://') + 3);
            if (str_starts_with($authority, '[')) {
                $closingBracket = strpos($authority, ']');
                if ($closingBracket === false) {
                    return false;
                }
                $suffix = substr($authority, $closingBracket + 1);
                if ($suffix !== '' && ! preg_match('/^:\\d+$/D', $suffix)) {
                    return false;
                }
                $hasExplicitPort = $suffix !== '';
            } else {
                $colonCount = substr_count($authority, ':');
                if ($colonCount > 1) {
                    return false;
                }
                $hasExplicitPort = $colonCount === 1;
                if ($hasExplicitPort && ! preg_match('/^\\d+$/D', substr($authority, strrpos($authority, ':') + 1))) {
                    return false;
                }
            }

            if ($hasExplicitPort !== array_key_exists('port', $parts)) {
                return false;
            }
            if (array_key_exists('port', $parts)
                && (! is_int($parts['port']) || $parts['port'] < 1 || $parts['port'] > 65535)) {
                return false;
            }

            $originPort = $parts['port'] ?? ($originScheme === 'https' ? 443 : 80);
            return strcasecmp($originHost, $request->getHost()) === 0
                && $originPort === $request->getPort();
        } catch (Throwable) {
            return false;
        }
    }

    private function error(string $message, int $status): JsonResponse
    {
        return response()->json(['success' => false, 'error' => $message], $status);
    }
}
