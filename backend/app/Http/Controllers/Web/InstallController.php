<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Support\EnvFileWriter;
use App\Support\SetupCode;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class InstallController extends Controller
{
    public function show(Request $request): Response
    {
        if (! SetupCode::exists()) {
            abort(404);
        }

        $status = SetupCode::status();
        $blocked = $status === 'ok' ? null : $status;

        return response()->view('install.index', [
            'defaults' => $this->defaults($request),
            'errors' => [],
            'blocked' => $blocked,
            'remaining' => $blocked === null ? SetupCode::remainingAttempts() : null,
        ]);
    }

    public function store(Request $request): Response
    {
        if (! SetupCode::exists()) {
            abort(404);
        }
        if (! $this->originMatches($request)) {
            abort(403);
        }

        return response('', 501);
    }

    /** Origin (or Referer) host must equal the host the request was made to. */
    private function originMatches(Request $request): bool
    {
        $source = $request->headers->get('Origin') ?: $request->headers->get('Referer');
        if (! is_string($source) || $source === '') {
            return false;
        }
        $parts = parse_url($source);
        if (! is_array($parts) || empty($parts['host'])) {
            return false;
        }
        $host = strtolower($parts['host']);
        if (str_contains($host, ':')) {
            $host = '['.trim($host, '[]').']';
        }
        $scheme = $request->getScheme();
        $port = $parts['port'] ?? (($parts['scheme'] ?? $scheme) === 'https' ? 443 : 80);
        $defaultPort = $scheme === 'https' ? 443 : 80;
        $origin = $host.($port === $defaultPort ? '' : ':'.$port);

        return $origin === strtolower($request->getHttpHost());
    }

    /** @return array<string, string> */
    private function defaults(Request $request): array
    {
        $defaults = [
            'dbHost' => '127.0.0.1',
            'dbPort' => '3306',
            'dbDatabase' => '',
            'dbUsername' => '',
            'appUrl' => 'https://'.$request->getHost(),
            'adminName' => '',
            'adminEmail' => '',
        ];

        try {
            $env = new EnvFileWriter((string) config('install.env_path'));
            foreach (['dbHost' => 'DB_HOST', 'dbPort' => 'DB_PORT', 'dbDatabase' => 'DB_DATABASE', 'dbUsername' => 'DB_USERNAME'] as $field => $key) {
                $value = $env->get($key);
                if ($value !== null && $value !== '') {
                    $defaults[$field] = $value;
                }
            }
        } catch (\Throwable) {
            // Malformed .env: keep the hard defaults.
        }

        return $defaults;
    }
}
