<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        if (! $this->hasSameOrigin($request)) {
            return response()->json(['error' => 'Geçersiz istek kaynağı.'], 403);
        }

        if (! str_contains(strtolower((string) $request->header('Content-Type')), 'application/json')) {
            return response()->json(['error' => 'İstek JSON formatında olmalı.'], 415);
        }

        $body = $request->json()->all();
        if (! is_array($body) || ! is_string($body['email'] ?? null) || ! is_string($body['password'] ?? null)) {
            return response()->json(['error' => 'E-posta veya parola hatalı.'], 400);
        }

        $email = mb_strtolower(trim($body['email']));
        $password = $body['password'];
        if (mb_strlen($email) > 254 || $password === '' || mb_strlen($password) > 200) {
            return response()->json(['error' => 'E-posta veya parola hatalı.'], 400);
        }

        $admin = AdminUser::query()->where('email', $email)->first();
        if (! $admin || ! $admin->isActive || ! Hash::check($password, $admin->passwordHash)) {
            return response()->json(['error' => 'E-posta veya parola hatalı.'], 401);
        }

        Auth::guard('web')->login($admin);
        $request->session()->regenerate();
        $admin->forceFill(['lastLoginAt' => now()])->save();

        return response()->json([
            'success' => true,
            'admin' => [
                'id' => $admin->id,
                'role' => $admin->role->value,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        if (! $this->hasSameOrigin($request)) {
            return response()->json(['error' => 'Geçersiz istek kaynağı.'], 403);
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['success' => true]);
    }

    private function hasSameOrigin(Request $request): bool
    {
        $origin = $request->header('Origin');
        if (! is_string($origin) || $origin === '') {
            return $this->logOriginRejection($request, 'origin_missing', null);
        }

        try {
            $originParts = parse_url($origin);
            if (! is_array($originParts)) {
                return $this->logOriginRejection($request, 'origin_malformed', null);
            }

            if (isset($originParts['user'])
                || isset($originParts['pass'])
                || isset($originParts['path'])
                || isset($originParts['query'])
                || isset($originParts['fragment'])) {
                return $this->logOriginRejection($request, 'origin_has_non_origin_components', null);
            }

            $originScheme = strtolower((string) ($originParts['scheme'] ?? ''));
            if (! in_array($originScheme, ['http', 'https'], true)) {
                return $this->logOriginRejection($request, 'origin_scheme_invalid', null);
            }
            if ($originScheme !== strtolower($request->getScheme())) {
                return $this->logOriginRejection($request, 'origin_scheme_mismatch', null);
            }
            if (! isset($originParts['host'])) {
                return $this->logOriginRejection($request, 'origin_host_missing', null);
            }

            $originAuthority = $this->normalizedAuthority($originParts, $originScheme);
            if ($originAuthority === null) {
                return $this->logOriginRejection($request, 'origin_authority_invalid', null);
            }

            $isAllowedFrontend = false;
            foreach ((array) config('sanctum.stateful', []) as $statefulDomain) {
                if (! is_string($statefulDomain) || $statefulDomain === '' || str_contains($statefulDomain, '*')) {
                    continue;
                }

                $configuredParts = filter_var($statefulDomain, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)
                    ? ['host' => $statefulDomain]
                    : parse_url('http://'.$statefulDomain);
                if (! is_array($configuredParts)
                    || ! isset($configuredParts['host'])
                    || isset($configuredParts['user'])
                    || isset($configuredParts['pass'])
                    || isset($configuredParts['path'])
                    || isset($configuredParts['query'])
                    || isset($configuredParts['fragment'])) {
                    continue;
                }

                if ($this->normalizedAuthority($configuredParts, $originScheme) === $originAuthority) {
                    $isAllowedFrontend = true;
                    break;
                }
            }

            // Sanctum's stateful domains are the explicit frontend host allowlist.
            // The backend request host can also appear there; never treat that
            // internal Laravel address as the browser-facing frontend origin.
            $backendAuthority = $this->upstreamAuthority($request);
            if ($backendAuthority !== null && hash_equals($backendAuthority, $originAuthority)) {
                return $this->logOriginRejection($request, 'backend_origin', $isAllowedFrontend);
            }

            if (! $isAllowedFrontend) {
                return $this->logOriginRejection($request, 'origin_not_allowlisted', false);
            }

            $referer = $request->header('Referer');
            if ($referer === null || $referer === '') {
                return true;
            }

            $refererParts = parse_url($referer);
            if (! is_array($refererParts)) {
                return $this->logOriginRejection($request, 'referer_malformed', true);
            }
            if (! isset($refererParts['scheme'], $refererParts['host'])
                || isset($refererParts['user'])
                || isset($refererParts['pass'])) {
                return $this->logOriginRejection($request, 'referer_malformed', true);
            }

            $refererScheme = strtolower((string) $refererParts['scheme']);
            if ($refererScheme !== $originScheme
                || $this->normalizedAuthority($refererParts, $refererScheme) !== $originAuthority) {
                return $this->logOriginRejection($request, 'referer_mismatch', true);
            }

            return true;
        } catch (\Throwable) {
            return $this->logOriginRejection($request, 'origin_validation_exception', null);
        }
    }

    private function logOriginRejection(Request $request, string $reason, ?bool $allowlistMatch): false
    {
        try {
            Log::warning('Admin origin validation rejected', [
                'reason' => $reason,
                'origin' => $request->header('Origin'),
                'referer' => $request->header('Referer'),
                'request_scheme' => $request->getScheme(),
                'request_scheme_and_http_host' => $request->getSchemeAndHttpHost(),
                'x_forwarded_host' => $request->header('X-Forwarded-Host'),
                'x_forwarded_proto' => $request->header('X-Forwarded-Proto'),
                'allowlist_match' => $allowlistMatch,
            ]);
        } catch (\Throwable) {
            // Diagnostics must never change the origin check's deny decision.
        }

        return false;
    }

    private function upstreamAuthority(Request $request): ?string
    {
        $rawHost = $request->headers->get('HOST');
        if (! is_string($rawHost) || $rawHost === '') {
            return null;
        }

        $hostParts = parse_url('http://'.$rawHost);
        if (! is_array($hostParts)
            || ! isset($hostParts['host'])
            || isset($hostParts['user'])
            || isset($hostParts['pass'])
            || isset($hostParts['path'])
            || isset($hostParts['query'])
            || isset($hostParts['fragment'])) {
            return null;
        }

        $serverPort = $request->server->get('SERVER_PORT');
        $port = $hostParts['port'] ?? (is_numeric($serverPort) ? (int) $serverPort : null);
        if ($port === null) {
            return null;
        }

        return $this->normalizedAuthority([
            'host' => $hostParts['host'],
            'port' => (int) $port,
        ], 'http');
    }

    /** @param array<string, mixed> $parts */
    private function normalizedAuthority(array $parts, string $scheme): ?string
    {
        $host = strtolower(trim((string) ($parts['host'] ?? ''), '[]'));
        if ($host === '' || ! in_array($scheme, ['http', 'https'], true)) {
            return null;
        }

        $port = $parts['port'] ?? ($scheme === 'https' ? 443 : 80);
        if (! is_int($port) || $port < 1 || $port > 65535) {
            return null;
        }

        return $host.':'.$port;
    }
}
