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

        // no-store: the redirect must not outlive the installation in a browser or proxy cache.
        if ($path === 'api' || str_starts_with($path, 'api/')) {
            return response()->json(['success' => false, 'error' => 'Site kurulumu tamamlanmadı.'], 503)
                ->header('Cache-Control', 'no-store');
        }

        return redirect('/kurulum')->header('Cache-Control', 'no-store');
    }
}
