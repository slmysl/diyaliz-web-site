<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\AdminProfileResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $admin = $request->user();
        if (! $admin || ! $admin->isActive) {
            return response()->json(['success' => false, 'error' => 'Oturum bulunamadı.'], 401);
        }

        return response()->json(['success' => true, 'profile' => new AdminProfileResource($admin)]);
    }

    public function update(Request $request): JsonResponse
    {
        $admin = $request->user();
        if (! $admin || ! $admin->isActive) {
            return response()->json(['success' => false, 'error' => 'Oturum bulunamadı.'], 401);
        }

        if (! $this->hasSameOrigin($request)) {
            return response()->json(['success' => false, 'error' => 'Geçersiz istek kaynağı.'], 403);
        }

        $body = $request->json()->all();
        if (! is_array($body)) {
            return response()->json(['success' => false, 'error' => 'Geçersiz istek verisi.'], 400);
        }

        foreach (['id', 'role', 'isActive', 'adminId'] as $forbidden) {
            if (array_key_exists($forbidden, $body)) {
                return response()->json(['success' => false, 'error' => 'Profil isteğinde yetki alanları değiştirilemez.'], 403);
            }
        }

        $data = [];
        if (array_key_exists('name', $body)) {
            if (! is_string($body['name']) || mb_strlen(trim($body['name'])) < 2 || mb_strlen(trim($body['name'])) > 100) {
                return response()->json(['success' => false, 'error' => 'Ad soyad 2-100 karakter arasında olmalıdır.'], 400);
            }
            $data['name'] = trim($body['name']);
        }

        if (array_key_exists('email', $body)) {
            if (! is_string($body['email'])) {
                return response()->json(['success' => false, 'error' => 'Geçersiz e-posta adresi.'], 400);
            }
            $email = mb_strtolower(trim($body['email']));
            if (! filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190) {
                return response()->json(['success' => false, 'error' => 'Geçerli bir e-posta adresi girin.'], 400);
            }
            $owner = $admin->newQuery()->where('email', $email)->whereKeyNot($admin->getKey())->exists();
            if ($owner) {
                return response()->json(['success' => false, 'error' => 'Bu e-posta adresi başka bir yönetici tarafından kullanılıyor.'], 409);
            }
            $data['email'] = $email;
        }

        $passwordProvided = array_key_exists('currentPassword', $body) || array_key_exists('newPassword', $body);
        if ($passwordProvided) {
            if (! is_string($body['currentPassword'] ?? null) || ! is_string($body['newPassword'] ?? null)
                || mb_strlen($body['newPassword']) < 10 || mb_strlen($body['newPassword']) > 200) {
                return response()->json(['success' => false, 'error' => 'Mevcut şifrenizi ve en az 10 karakterlik yeni şifrenizi girin.'], 400);
            }
            if (! Hash::check($body['currentPassword'], $admin->passwordHash)) {
                return response()->json(['success' => false, 'error' => 'Mevcut şifreniz hatalı.'], 403);
            }
            $data['passwordHash'] = Hash::make($body['newPassword']);
        }

        if ($data === []) {
            return response()->json(['success' => false, 'error' => 'Güncellenecek bilgi bulunamadı.'], 400);
        }

        $admin->fill($data)->save();
        $admin->refresh();

        return response()->json(['success' => true, 'profile' => new AdminProfileResource($admin)]);
    }

    private function hasSameOrigin(Request $request): bool
    {
        $origin = $request->header('Origin');
        $host = $request->header('X-Forwarded-Host') ?: $request->header('Host');
        if (! $origin || ! $host) {
            return false;
        }
        try {
            $originScheme = strtolower((string) parse_url($origin, PHP_URL_SCHEME));
            return in_array($originScheme, ['http', 'https'], true)
                && $originScheme === strtolower($request->getScheme())
                && parse_url($origin, PHP_URL_HOST) !== null
                && strcasecmp((string) parse_url($origin, PHP_URL_HOST), preg_replace('/:\d+$/', '', $host)) === 0
                && (parse_url($origin, PHP_URL_PORT) ?? ($originScheme === 'https' ? 443 : 80)) === (preg_match('/:(\d+)$/', $host, $matches) ? (int) $matches[1] : ($originScheme === 'https' ? 443 : 80));
        } catch (\Throwable) {
            return false;
        }
    }
}
