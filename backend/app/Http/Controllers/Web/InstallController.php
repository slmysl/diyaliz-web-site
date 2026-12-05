<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Services\SiteInstaller;
use App\Support\EnvFileWriter;
use App\Support\SetupCode;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use PDOException;
use RuntimeException;
use Throwable;

class InstallController extends Controller
{
    public function show(Request $request): Response
    {
        if (! SetupCode::exists()) {
            abort(404, '', ['Cache-Control' => 'no-store']);
        }

        $status = SetupCode::status();
        $blocked = $status === 'ok' ? null : $status;

        return $this->noStore(response()->view('install.index', [
            'defaults' => $this->defaults($request),
            'errors' => [],
            'blocked' => $blocked,
            'remaining' => $blocked === null ? SetupCode::remainingAttempts() : null,
        ]));
    }

    public function store(Request $request, SiteInstaller $installer): Response
    {
        if (! SetupCode::exists()) {
            abort(404, '', ['Cache-Control' => 'no-store']);
        }

        return $this->noStore($this->process($request, $installer));
    }

    private function process(Request $request, SiteInstaller $installer): Response
    {
        if (! $this->originMatches($request)) {
            return $this->message('İstek reddedildi', [
                'Form, tarayıcıda açık olan adresle aynı adresten (http/https ve alan adı) gönderilmedi.',
                'Site Cloudflare gibi bir vekil sunucunun arkasındaysa ve tarayıcı https kullanırken sunucuya http ile ulaşılıyorsa bu hata görülür. Cloudflare\'de SSL/TLS modunu "Full" (veya "Full (strict)") yapın ya da vekil sunucunun IP adreslerini .env dosyasındaki TRUSTED_PROXIES değerine ekleyin.',
                'Ardından /kurulum sayfasını yenileyip formu tekrar gönderin.',
            ], 403);
        }

        $input = $this->input($request);

        // 1. Code
        $status = SetupCode::verify($input['code']);
        if ($status === 'locked' || $status === 'expired') {
            return $this->blocked($status);
        }
        if ($status !== 'ok') {
            return $this->formError($request, $input, ['Kurulum kodu hatalı (kalan deneme: '.SetupCode::remainingAttempts().')']);
        }

        // 2. Fields (DB-free checks; e-mail uniqueness is checked after migrate)
        $errors = $this->validateFields($input, $installer);
        if ($errors !== []) {
            return $this->formError($request, $input, $errors);
        }
        $appUrl = rtrim($input['appUrl'], '/');

        $env = new EnvFileWriter((string) config('install.env_path'));
        $password = $input['dbPassword'] !== '' ? $input['dbPassword'] : (string) ($this->envValue($env, 'DB_PASSWORD') ?? '');

        // 3. Connection
        $error = $this->connect([
            'host' => $input['dbHost'],
            'port' => $input['dbPort'],
            'database' => $input['dbDatabase'],
            'username' => $input['dbUsername'],
            'password' => $password,
        ]);
        if ($error !== null) {
            return $this->formError($request, $input, [$error]);
        }

        // 4. .env
        try {
            $env->set([
                'DB_HOST' => $input['dbHost'],
                'DB_PORT' => $input['dbPort'],
                'DB_DATABASE' => $input['dbDatabase'],
                'DB_USERNAME' => $input['dbUsername'],
                'DB_PASSWORD' => $password,
                'APP_URL' => $appUrl,
                'SESSION_SECURE_COOKIE' => str_starts_with(strtolower($appUrl), 'https://') ? 'true' : 'false',
                'SANCTUM_STATEFUL_DOMAINS' => $this->statefulDomains($appUrl),
                'MEDIA_ROOT' => $this->mediaRoot($env),
            ]);
        } catch (Throwable) {
            return $this->formError($request, $input, ['.env yazılamadı; betiği root olarak tekrar çalıştırın.']);
        }

        // 5. Install
        @set_time_limit(300);
        $adminExisted = false;
        try {
            $installer->migrate();
            $installer->seedDiagrams();
            $installer->ensureSettings();
            if ($installer->hasSuperAdmin()) {
                $adminExisted = true;
            } else {
                $adminError = $installer->validateAdmin($input['adminName'], $input['adminEmail'], $input['adminPassword']);
                if ($adminError !== null) {
                    return $this->formError($request, $input, [$adminError]);
                }
                $installer->createSuperAdmin($input['adminName'], $input['adminEmail'], $input['adminPassword']);
            }
        } catch (PDOException $e) {
            // Covers QueryException: its message carries SQL and bindings, never show it.
            report($e);

            return $this->formError($request, $input, ['Veritabanı işlemi başarısız oldu. Ayrıntılar sunucu günlüğüne yazıldı; tekrar deneyin.']);
        } catch (RuntimeException $e) {
            return $this->formError($request, $input, [$e->getMessage()]);
        } catch (Throwable $e) {
            report($e);

            return $this->formError($request, $input, ['Kurulum sırasında beklenmeyen bir hata oluştu. Tekrar deneyin.']);
        }

        // 6. Finish
        if (! SetupCode::consume()) {
            return $this->message('Kurulum kodu silinemedi', [
                'Kurulum kodu dosyası silinemedi: storage/app/kurulum.json dosyasını silin.',
                'Dosya silinene kadar site kurulum ekranına yönlenir.',
            ], 500);
        }
        if (config('install.cache_after_install')) {
            $this->rebuildCaches();
        }

        return response()->view('install.done', ['adminExisted' => $adminExisted]);
    }

    /** @return array<string, string> */
    private function input(Request $request): array
    {
        $fields = ['code', 'dbHost', 'dbPort', 'dbDatabase', 'dbUsername', 'dbPassword', 'appUrl',
            'adminName', 'adminEmail', 'adminPassword', 'adminPasswordConfirmation'];
        $posted = $request->request->all();
        $input = [];
        foreach ($fields as $field) {
            $value = $posted[$field] ?? '';
            $value = is_scalar($value) ? (string) $value : '';
            $input[$field] = in_array($field, ['dbPassword', 'adminPassword', 'adminPasswordConfirmation'], true)
                ? $value
                : trim($value);
        }

        return $input;
    }

    /** @return list<string> */
    private function validateFields(array $input, SiteInstaller $installer): array
    {
        $errors = [];
        foreach (['dbHost', 'dbPort', 'dbDatabase', 'dbUsername', 'dbPassword'] as $field) {
            if (preg_match('/[\r\n\0]/', $input[$field])) {
                $errors[] = 'Veritabanı bilgileri satır sonu içeremez.';
                break;
            }
        }
        if ($input['dbHost'] === '' || strlen($input['dbHost']) > 255) {
            $errors[] = 'Veritabanı sunucusu zorunludur.';
        }
        if (! preg_match('/^\d{1,5}$/', $input['dbPort']) || (int) $input['dbPort'] < 1 || (int) $input['dbPort'] > 65535) {
            $errors[] = 'Port 1 ile 65535 arasında olmalıdır.';
        }
        if (! preg_match('/^[A-Za-z0-9_$-]{1,64}$/', $input['dbDatabase'])) {
            $errors[] = 'Veritabanı adı geçersiz.';
        }
        if ($input['dbUsername'] === '' || strlen($input['dbUsername']) > 255) {
            $errors[] = 'Veritabanı kullanıcısı zorunludur.';
        }
        if (! $this->validAppUrl($input['appUrl'])) {
            $errors[] = 'Site adresi geçersiz.';
        }

        $adminError = $installer->validateAdminFields($input['adminName'], $input['adminEmail'], $input['adminPassword']);
        if ($adminError !== null) {
            $errors[] = $adminError;
        } elseif ($input['adminPassword'] !== $input['adminPasswordConfirmation']) {
            $errors[] = 'Şifreler eşleşmiyor.';
        }

        return $errors;
    }

    private function validAppUrl(string $url): bool
    {
        if (preg_match('/[\s\x00-\x1F]/', $url) || filter_var($url, FILTER_VALIDATE_URL) === false) {
            return false;
        }
        $parts = parse_url($url);
        if (! is_array($parts) || empty($parts['host'])) {
            return false;
        }
        $scheme = strtolower($parts['scheme'] ?? '');

        return in_array($scheme, ['http', 'https'], true)
            && ! isset($parts['user'])
            && ! isset($parts['query'])
            && ! isset($parts['fragment'])
            && in_array($parts['path'] ?? '', ['', '/'], true);
    }

    /**
     * Tries the submitted credentials. Reuses the current connection when nothing changed
     * (purging would drop an open transaction); otherwise reconfigures the default connection
     * and restores the previous settings on failure.
     *
     * @param  array{host: string, port: string, database: string, username: string, password: string}  $values
     */
    private function connect(array $values): ?string
    {
        $name = (string) config('database.default');
        $key = "database.connections.$name";
        $original = (array) config($key);

        $same = true;
        foreach ($values as $field => $value) {
            if ((string) ($original[$field] ?? '') !== $value) {
                $same = false;
                break;
            }
        }

        try {
            if (! $same) {
                config([$key => array_merge($original, $values, ['port' => (int) $values['port']])]);
                DB::purge($name);
            }
            DB::connection($name)->getPdo();
            DB::connection($name)->select('select 1');

            return null;
        } catch (Throwable $e) {
            if (! $same) {
                config([$key => $original]);
                DB::purge($name);
            }

            return 'Veritabanına bağlanılamadı: '.$this->cleanDbMessage($e->getMessage(), $values['password']);
        }
    }

    private function cleanDbMessage(string $message, string $password): string
    {
        if ($password !== '') {
            $message = str_replace($password, '***', $message);
        }
        foreach (['(Connection:', 'SQL:'] as $marker) {
            $pos = strpos($message, $marker);
            if ($pos !== false) {
                $message = substr($message, 0, $pos);
            }
        }
        $message = trim(preg_replace('/\s+/', ' ', $message) ?? '');

        return mb_substr($message, 0, 200);
    }

    private function envValue(EnvFileWriter $env, string $key): ?string
    {
        try {
            return $env->get($key);
        } catch (Throwable) {
            return null;
        }
    }

    /** Absolute, normalized media root (relative values are resolved against base_path()). */
    /**
     * Admin paneli API isteklerinde oturumu kullanabilsin diye site alan adı (ve www eşi) Sanctum'a tanıtılır.
     */
    private function statefulDomains(string $appUrl): string
    {
        $parts = parse_url($appUrl);
        $host = strtolower((string) ($parts['host'] ?? ''));
        $port = isset($parts['port']) ? ':'.$parts['port'] : '';
        $domains = [$host.$port];

        if ($host !== 'localhost' && filter_var(trim($host, '[]'), FILTER_VALIDATE_IP) === false) {
            $domains[] = str_starts_with($host, 'www.') ? substr($host, 4).$port : 'www.'.$host.$port;
        }

        return implode(',', $domains);
    }

    private function mediaRoot(EnvFileWriter $env): string
    {
        $value = $this->envValue($env, 'MEDIA_ROOT');
        if ($value === null || trim($value) === '') {
            $value = (string) config('media.root');
        }
        $value = str_replace('\\', '/', trim($value));
        if (! $this->isAbsolutePath($value)) {
            $value = str_replace('\\', '/', base_path()).'/'.$value;
        }

        return $this->normalizePath($value);
    }

    private function isAbsolutePath(string $path): bool
    {
        return str_starts_with($path, '/') || preg_match('#^[A-Za-z]:/#', $path) === 1;
    }

    /** Collapses '.' and '..' segments without requiring the path to exist. */
    private function normalizePath(string $path): string
    {
        $prefix = '';
        if (preg_match('#^[A-Za-z]:/#', $path)) {
            $prefix = substr($path, 0, 3);
            $path = substr($path, 3);
        } elseif (str_starts_with($path, '/')) {
            $prefix = '/';
            $path = ltrim($path, '/');
        }

        $segments = [];
        foreach (explode('/', $path) as $segment) {
            if ($segment === '' || $segment === '.') {
                continue;
            }
            if ($segment === '..') {
                array_pop($segments);

                continue;
            }
            $segments[] = $segment;
        }

        return $prefix.implode('/', $segments);
    }

    private function rebuildCaches(): void
    {
        foreach (['config:clear', 'config:cache', 'route:cache', 'view:cache'] as $command) {
            try {
                Artisan::call($command);
            } catch (Throwable) {
                // Best effort: the next deploy caches again.
            }
        }
    }

    /** The page carries the setup form or install state: browsers and proxies must not keep it. */
    private function noStore(Response $response): Response
    {
        $response->headers->set('Cache-Control', 'no-store');

        return $response;
    }

    /** @param  list<string>  $lines */
    private function message(string $title, array $lines, int $status): Response
    {
        return response()->view('install.message', ['title' => $title, 'lines' => $lines], $status);
    }

    private function blocked(string $status): Response
    {
        return response()->view('install.index', [
            'defaults' => [],
            'errors' => [],
            'blocked' => $status,
            'remaining' => null,
        ], 422);
    }

    /** Re-renders the form with the submitted values, never the passwords. */
    private function formError(Request $request, array $input, array $errors): Response
    {
        $defaults = $this->defaults($request);
        foreach (['dbHost', 'dbPort', 'dbDatabase', 'dbUsername', 'appUrl', 'adminName', 'adminEmail'] as $field) {
            $defaults[$field] = $input[$field];
        }

        return response()->view('install.index', [
            'defaults' => $defaults,
            'errors' => $errors,
            'blocked' => null,
            'remaining' => SetupCode::remainingAttempts(),
        ], 422);
    }

    /** Origin (or Referer) scheme and host must equal those the request was made to. */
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
        $scheme = $request->getScheme();
        if (strtolower($parts['scheme'] ?? '') !== $scheme) {
            return false;
        }
        $host = strtolower($parts['host']);
        if (str_contains($host, ':')) {
            $host = '['.trim($host, '[]').']';
        }
        $defaultPort = $scheme === 'https' ? 443 : 80;
        $port = $parts['port'] ?? $defaultPort;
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
