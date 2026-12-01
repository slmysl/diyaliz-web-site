<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AdminRole;
use App\Enums\AppointmentStatus;
use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\Appointment;
use App\Services\Api\AdminPermissionService;
use App\Services\Api\AppointmentService;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

final class AppointmentController extends Controller
{
    public function __construct(
        private readonly AdminPermissionService $permissions,
        private readonly AppointmentService $appointments,
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $admin = $this->admin($request);
        if (! $admin || ! $this->permissions->allows($admin, 'appointments.view')) return $this->error('Bu işlem için yetkiniz yok.', $admin ? 403 : 401);

        $status = $request->query('status');
        if ($status !== null && ! is_string($status)) return $this->error('Geçersiz randevu durumu.', 400);
        if ($status && $status !== 'ALL' && ! $this->validStatus($status)) return $this->error('Geçersiz randevu durumu.', 400);
        $date = $request->query('date');
        $parsedDate = null;
        if ($date !== null && $date !== '') {
            if (! is_string($date)) return $this->error('Geçersiz randevu tarihi.', 400);
            try {
                $parsedDate = CarbonImmutable::createFromFormat('!Y-m-d', $date, 'UTC');
                if (! $parsedDate || $parsedDate->format('Y-m-d') !== $date) return $this->error('Geçersiz randevu tarihi.', 400);
            } catch (Throwable) { return $this->error('Geçersiz randevu tarihi.', 400); }
        }
        $archived = $request->query('archived') === 'true';
        $rawPage = $request->query('page', '1');
        if (! is_string($rawPage) || ! preg_match('/^\d+$/D', $rawPage) || (int) $rawPage > 100000) return $this->error('Geçersiz sayfa numarası.', 400);
        $rawSearch = $request->query('q', '');
        if (! is_string($rawSearch)) return $this->error('Geçersiz arama terimi.', 400);
        $page = max(1, (int) $rawPage);
        $search = mb_substr(trim($rawSearch), 0, 100);

        $query = Appointment::query()->when($archived, fn (Builder $q) => $q->whereNotNull('archivedAt'), fn (Builder $q) => $q->whereNull('archivedAt'));
        if (! $archived && $status && $status !== 'ALL') $query->where('status', $status);
        if ($parsedDate) $query->whereDate('preferredDate', $parsedDate->toDateString());
        if ($search !== '') $query->where(function (Builder $q) use ($search): void {
            $q->where('fullName', 'like', '%'.$search.'%')->orWhere('phone', 'like', '%'.$search.'%')->orWhere('email', 'like', '%'.$search.'%');
        });

        $total = (clone $query)->count();
        $rows = $query->orderByDesc('createdAt')->offset(($page - 1) * 20)->limit(20)->get([
            'id', 'fullName', 'phone', 'email', 'preferredDate', 'preferredTime', 'message', 'status', 'adminNote', 'archivedAt', 'createdAt', 'updatedAt',
        ]);
        $groups = Appointment::query()->whereNull('archivedAt')->selectRaw('status, COUNT(*) as aggregate')->groupBy('status')->pluck('aggregate', 'status');

        return response()->json([
            'success' => true,
            'appointments' => $rows,
            'archived' => $archived,
            'pagination' => ['page' => $page, 'pageSize' => 20, 'total' => $total, 'totalPages' => max(1, (int) ceil($total / 20))],
            'counts' => ['ALL' => (int) $groups->sum(), 'PENDING' => (int) ($groups['PENDING'] ?? 0), 'CONFIRMED' => (int) ($groups['CONFIRMED'] ?? 0), 'REJECTED' => (int) ($groups['REJECTED'] ?? 0), 'CANCELLED' => (int) ($groups['CANCELLED'] ?? 0), 'COMPLETED' => (int) ($groups['COMPLETED'] ?? 0)],
        ]);
    }

    public function create(Request $request): JsonResponse
    {
        $admin = $this->admin($request);
        if (! $admin || ! $this->permissions->allows($admin, 'appointments.create')) return $this->error('Randevu talebi ekleme yetkiniz yok.', $admin ? 403 : 401);
        if (! $this->originAllowed($request)) return $this->error('Geçersiz istek kaynağı.', 403);
        $data = $request->json()->all();
        $validated = $this->validateAppointment($data, true);
        if (isset($validated['error'])) return $this->error($validated['error'], 400);
        try { $appointment = $this->appointments->createByAdmin($validated['data'], $admin->id); }
        catch (Throwable) { return $this->error('Randevu talebi kaydedilemedi.', 500); }
        return response()->json(['success' => true, 'appointment' => $appointment], 201);
    }

    public function update(Request $request): JsonResponse
    {
        $admin = $this->admin($request);
        if (! $admin) return $this->error('Oturum açmanız gerekiyor.', 401);
        if (! $this->originAllowed($request)) return $this->error('Geçersiz istek kaynağı.', 403);
        $data = $request->json()->all();
        if (! is_string($data['id'] ?? null)) return $this->error('Geçerli bir randevu seçin.', 400);
        $id = trim($data['id']);
        if ($id === '' || strlen($id) > 100) return $this->error('Geçerli bir randevu seçin.', 400);
        $status = $data['status'] ?? null; $note = $data['adminNote'] ?? null;
        if ($status !== null && ! $this->validStatus($status)) return $this->error('Geçersiz randevu durumu.', 400);
        if ($note !== null && (! is_string($note) || mb_strlen(trim($note)) > 1000)) return $this->error('Yönetici notu geçersiz.', 400);
        if ($status === null && $note === null) return $this->error('Güncellenecek bir alan belirtin.', 400);
        $appointment = Appointment::query()->whereKey($id)->whereNull('archivedAt')->first();
        if (! $appointment) return $this->error('Randevu bulunamadı veya arşivlenmiş.', 404);
        $changes = [];
        if ($status !== null && $status !== $appointment->status->value) {
            if (! $this->permissions->allows($admin, 'appointments.updateStatus')) return $this->error('Randevu durumunu değiştirme yetkiniz yok.', 403);
            $changes[] = 'Durum: '.$appointment->status->value.' → '.$status;
        }
        if ($note !== null && trim($note) !== ($appointment->adminNote ?? '')) {
            if (! $this->permissions->allows($admin, 'appointments.manageNotes')) return $this->error('Yönetici notlarını değiştirme yetkiniz yok.', 403);
            $changes[] = 'Yönetici notu güncellendi';
        }
        if ($changes === []) return response()->json(['success' => true, 'unchanged' => true]);

        $updated = DB::transaction(function () use ($appointment, $admin, $status, $note, $changes): Appointment {
            $appointment->fill(array_filter(['status' => $status, 'adminNote' => $note === null ? null : (trim($note) ?: null)], fn ($value) => $value !== null))->save();
            $appointment->actionLogs()->create(['adminUserId' => $admin->id, 'action' => 'ADMIN_UPDATE', 'details' => mb_substr(implode('; ', $changes), 0, 1000)]);
            return $appointment->fresh();
        });

        return response()->json(['success' => true, 'appointment' => $updated->only(['id', 'fullName', 'phone', 'preferredDate', 'preferredTime', 'status', 'adminNote', 'updatedAt'])]);
    }

    public function archive(Request $request, string $id): JsonResponse
    {
        $admin = $this->admin($request);
        if (! $admin || ! $this->permissions->allows($admin, 'appointments.archive')) {
            return $this->error('Randevuyu arşivlemek için yetkiniz yok.', $admin ? 403 : 401);
        }
        if (! $this->originAllowed($request)) return $this->error('Geçersiz istek kaynaği.', 403);

        $archivedAt = now();
        $appointment = DB::transaction(function () use ($id, $admin, $archivedAt): ?Appointment {
            $appointment = Appointment::query()->whereKey($id)->lockForUpdate()->first();
            if (! $appointment || $appointment->archivedAt !== null) return null;

            $appointment->forceFill(['archivedAt' => $archivedAt])->save();
            $appointment->actionLogs()->create([
                'adminUserId' => $admin->id,
                'action' => 'ADMIN_ARCHIVE',
                'details' => 'Randevu arşive alındı.',
            ]);
            return $appointment;
        });
        if (! $appointment) return $this->error('Randevu bulunamadı veya zaten arşivlenmiş.', 404);

        return response()->json([
            'success' => true,
            'message' => 'Randevu arşive alındı.',
            'id' => $appointment->id,
            'archivedAt' => $archivedAt,
        ]);
    }

    public function restore(Request $request): JsonResponse
    {
        $admin = $this->admin($request);
        if (! $admin || ! $this->permissions->allows($admin, 'appointments.restore')) return $this->error('Randevu geri yüklemek için yetkiniz yok.', $admin ? 403 : 401);
        if (! $this->originAllowed($request)) return $this->error('Geçersiz istek kaynağı.', 403);
        $rawId = $request->json('id');
        if (! is_string($rawId)) return $this->error('Geçerli bir randevu seçin.', 400);
        $id = trim($rawId);
        $appointment = Appointment::query()->whereKey($id)->whereNotNull('archivedAt')->first();
        if (! $appointment) return $this->error('Arşivlenmiş randevu bulunamadı veya zaten geri yüklenmiş.', 404);
        DB::transaction(function () use ($appointment, $admin): void {
            $appointment->forceFill(['archivedAt' => null])->save();
            $appointment->actionLogs()->create(['adminUserId' => $admin->id, 'action' => 'ADMIN_RESTORE', 'details' => 'Randevu arşivden geri yüklendi.']);
        });
        return response()->json(['success' => true, 'message' => 'Randevu arşivden başarıyla geri yüklendi.', 'id' => $appointment->id]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $admin = $this->admin($request);
        if (! $admin || ! $this->permissions->allows($admin, 'appointments.delete')) return $this->error('Randevuyu silmek için yetkiniz yok.', $admin ? 403 : 401);
        if (! $this->originAllowed($request)) return $this->error('Geçersiz istek kaynağı.', 403);
        $id = $request->query('id');
        if (! is_string($id) || trim($id) === '' || strlen($id) > 100) return $this->error('Geçerli bir randevu seçin.', 400);
        $appointment = Appointment::find($id);
        if (! $appointment) return $this->error('Randevu bulunamadı.', 404);
        DB::transaction(function () use ($appointment, $admin): void {
            $appointment->actionLogs()->create(['adminUserId' => $admin->id, 'action' => 'ADMIN_DELETE', 'details' => 'Randevu kalıcı olarak silindi.']);
            $appointment->delete();
        });
        return response()->json(['success' => true, 'message' => 'Randevu kalıcı olarak silindi. İşlem günlüğü korundu.', 'id' => $appointment->id]);
    }

    public function destroyLegacy(Request $request): JsonResponse
    {
        $admin = $this->admin($request);
        if (! $admin) return $this->error('Oturum açmanız gerekiyor.', 401);
        if (! in_array($admin->role, [AdminRole::SUPER_ADMIN, AdminRole::ADMIN], true)) return $this->error('Bu işlem için yetkiniz yok.', 403);
        if (! $this->originAllowed($request)) return $this->error('Geçersiz istek kaynağı.', 403);

        $rawId = $request->query('id', '');
        if (! is_string($rawId)) return $this->error('Geçerli bir randevu seçin.', 400);
        $id = trim($rawId);
        if ($id === '') return $this->error('Silinecek randevunun kimliği eksik.', 400);

        $appointment = Appointment::find($id);
        if (! $appointment) return $this->error('Randevu bulunamadı veya daha önce silinmiş.', 404);

        DB::transaction(function () use ($appointment, $admin): void {
            $appointment->actionLogs()->create([
                'adminUserId' => $admin->id,
                'action' => 'ADMIN_DELETE',
                'details' => 'Yönetici tarafından kalıcı olarak silindi.',
            ]);
            $appointment->delete();
        });

        return response()->json(['success' => true, 'message' => 'Randevu başarıyla silindi.', 'id' => $id]);
    }

    private function validateAppointment(array $data, bool $manual): array
    {
        foreach (['fullName', 'phone', 'preferredDate', 'preferredTime'] as $requiredString) {
            if (! is_string($data[$requiredString] ?? null)) return ['error' => 'Randevu bilgileri geçersiz.'];
        }
        foreach (['email', 'message', 'adminNote'] as $optionalString) {
            if (array_key_exists($optionalString, $data) && $data[$optionalString] !== null && ! is_string($data[$optionalString])) {
                return ['error' => 'Randevu bilgileri geçersiz.'];
            }
        }
        $name = trim($data['fullName']); $phone = trim($data['phone']);
        $date = $data['preferredDate']; $time = $data['preferredTime'];
        $digits = preg_replace('/\D/u', '', $phone) ?? '';
        if (mb_strlen($name) < 2 || mb_strlen($name) > 120) return ['error' => 'Ad soyad geçersiz.'];
        if (strlen($phone) > 25 || strlen($digits) < 10 || strlen($digits) > 15) return ['error' => 'Telefon numarası geçersiz.'];
        $email = is_string($data['email'] ?? null) ? trim($data['email']) : '';
        if (strlen($email) > 254 || ($email !== '' && ! filter_var($email, FILTER_VALIDATE_EMAIL))) return ['error' => 'E-posta adresi geçersiz.'];
        try { $parsed = CarbonImmutable::createFromFormat('!Y-m-d', $date, 'UTC'); } catch (Throwable) { $parsed = null; }
        if (! $parsed || $parsed->format('Y-m-d') !== $date || $date < now('UTC')->toDateString()) return ['error' => 'Randevu tarihi geçersiz.'];
        if (! preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $time)) return ['error' => 'Randevu saati geçersiz.'];
        $message = is_string($data['message'] ?? null) ? trim($data['message']) : ''; $note = is_string($data['adminNote'] ?? null) ? trim($data['adminNote']) : '';
        if (mb_strlen($message) > 1000 || mb_strlen($note) > 1000) return ['error' => 'Not alanı çok uzun.'];
        $status = $data['status'] ?? 'PENDING';
        if (! $this->validStatus($status)) return ['error' => 'Randevu durumu geçersiz.'];
        return ['data' => ['fullName' => $name, 'phone' => $phone, 'email' => $email ?: null, 'preferredDate' => $parsed, 'preferredTime' => $time, 'message' => $message ?: null, 'status' => AppointmentStatus::from($status), 'adminNote' => $note ?: null]];
    }

    private function validStatus(mixed $status): bool { return is_string($status) && AppointmentStatus::tryFrom($status) !== null; }
    private function admin(Request $request): ?AdminUser { $user = $request->user(); return $user instanceof AdminUser && $user->isActive ? $user : null; }
    private function originAllowed(Request $request): bool
    {
        $origin = $request->headers->get('Origin');
        $hostHeader = $request->headers->get('Host');
        if (! is_string($origin) || $origin === '' || trim($origin) !== $origin
            || ! is_string($hostHeader) || trim($hostHeader) === '') return false;
        try { $parts = parse_url($origin); } catch (\Throwable) { return false; }
        if (! is_array($parts) || ! isset($parts['scheme'], $parts['host'])
            || ! is_string($parts['scheme']) || ! is_string($parts['host'])
            || (array_key_exists('port', $parts) && ! is_int($parts['port']))
            || array_key_exists('user', $parts) || array_key_exists('pass', $parts)
            || array_key_exists('path', $parts) || array_key_exists('query', $parts)
            || array_key_exists('fragment', $parts)) return false;
        $originScheme = strtolower($parts['scheme']);
        $requestScheme = strtolower($request->getScheme());
        if (! in_array($originScheme, ['http', 'https'], true)
            || ! in_array($requestScheme, ['http', 'https'], true) || $originScheme !== $requestScheme) return false;
        try { $requestHost = $request->getHost(); $requestPort = $request->getPort(); } catch (\Throwable) { return false; }
        if ($requestHost === '' || strcasecmp($parts['host'], $requestHost) !== 0) return false;
        $originPort = $parts['port'] ?? ($originScheme === 'https' ? 443 : 80);
        if (! is_int($originPort) || $originPort < 1 || $originPort > 65535
            || (! is_int($requestPort) && !(is_string($requestPort) && ctype_digit($requestPort)))) return false;
        $requestPort = (int) $requestPort;
        return $requestPort >= 1 && $requestPort <= 65535 && $originPort === $requestPort;
    }
    private function error(string $message, int $status): JsonResponse { return response()->json(['success' => false, 'error' => $message], $status); }
}
