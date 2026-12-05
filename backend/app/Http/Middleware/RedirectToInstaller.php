<?php

namespace App\Http\Middleware;

use App\Support\SetupCode;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RedirectToInstaller
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! SetupCode::exists()) {
            return $next($request);
        }

        $path = trim($request->path(), '/');
        if ($path === 'kurulum' || $path === 'api/health') {
            return $next($request);
        }

        if ($path === 'api' || str_starts_with($path, 'api/')) {
            return response()->json(['success' => false, 'error' => 'Site kurulumu tamamlanmadı.'], 503);
        }

        return redirect('/kurulum');
    }
}
