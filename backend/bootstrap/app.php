<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Middleware\RedirectToInstaller;
use Illuminate\Validation\ValidationException;
use App\Http\Middleware\RequireAdminPermission;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Illuminate\Database\Eloquent\ModelNotFoundException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function (): void {
            Route::middleware([])->group(base_path('routes/install.php'));
        },
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $trustedProxySetting = (string) env('TRUSTED_PROXIES', '127.0.0.1,::1');
        $trustedProxies = array_values(array_filter(array_map('trim', explode(',', $trustedProxySetting))));
        if ($trustedProxies === []) {
            throw new LogicException('TRUSTED_PROXIES must contain explicit proxy IP addresses or CIDRs.');
        }
        foreach ($trustedProxies as $trustedProxy) {
            if ($trustedProxy === '*') {
                throw new LogicException('TRUSTED_PROXIES must not trust every proxy.');
            }

            $parts = explode('/', $trustedProxy, 2);
            $address = $parts[0];
            $ipVersion = filter_var($address, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)
                ? 4
                : (filter_var($address, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6) ? 6 : 0);
            $prefixIsValid = ! isset($parts[1])
                || (ctype_digit($parts[1]) && (int) $parts[1] <= ($ipVersion === 4 ? 32 : 128));
            if ($ipVersion === 0 || ! $prefixIsValid) {
                throw new LogicException('TRUSTED_PROXIES contains an invalid IP address or CIDR.');
            }
        }

        $middleware->trustProxies(
            at: $trustedProxies,
            headers: Request::HEADER_X_FORWARDED_FOR
                | Request::HEADER_X_FORWARDED_HOST
                | Request::HEADER_X_FORWARDED_PROTO,
        );
        $middleware->web(prepend: [RedirectToInstaller::class]);
        $middleware->api(prepend: [RedirectToInstaller::class]);
        $middleware->statefulApi();
        $middleware->redirectGuestsTo('/admin/giris');
        $middleware->alias(['permission' => RequireAdminPermission::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (AuthenticationException $exception, $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'error' => 'Oturum bulunamadı.',
                ], 401);
            }

            return null;
        });
        $exceptions->render(function (Throwable $exception, Request $request) {
            if (! $request->is('api/*') || $exception instanceof ValidationException) {
                return null;
            }

            if ($exception instanceof HttpExceptionInterface) {
                return response()->json([
                    'success' => false,
                    'error' => 'İstek işlenemedi.',
                ], $exception->getStatusCode(), $exception->getHeaders());
            }

            if ($exception instanceof ModelNotFoundException) {
                return response()->json(['success' => false, 'error' => 'Kayıt bulunamadı.'], 404);
            }

            return response()->json([
                'success' => false,
                'error' => 'Beklenmeyen sunucu hatası.',
            ], 500);
        });
    })->create();
