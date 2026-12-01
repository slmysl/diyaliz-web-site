<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AppointmentStatus;
use App\Enums\BlogPostStatus;
use App\Http\Controllers\Controller;
use App\Models\AdminUser;
use App\Models\Appointment;
use App\Models\AppointmentActionLog;
use App\Models\BlogPost;
use App\Models\Doctor;
use App\Models\FAQ;
use App\Models\GalleryImage;
use App\Models\SiteSettings;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

final class DashboardController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $admin = $request->user();

        if (! $admin instanceof AdminUser || ! $admin->isActive) {
            return response()->json(['success' => false, 'error' => 'Oturum bulunamadı.'], 401);
        }

        $now = now();
        $todayStart = $now->copy()->startOfDay();
        $tomorrowStart = $todayStart->copy()->addDay();
        $monthStart = $now->copy()->startOfMonth();
        $nextMonthStart = $monthStart->copy()->addMonth();
        $chartStart = $monthStart->copy()->subMonths(5);

        $monthlyRows = Appointment::query()
            ->selectRaw('YEAR(`createdAt`) as year, MONTH(`createdAt`) as month, COUNT(*) as total')
            ->where('createdAt', '>=', $chartStart)
            ->where('createdAt', '<', $nextMonthStart)
            ->groupByRaw('YEAR(`createdAt`), MONTH(`createdAt`)')
            ->get()
            ->keyBy(fn ($row) => sprintf('%04d-%02d', $row->year, $row->month));

        $months = collect(range(0, 5))->map(function (int $offset) use ($chartStart, $monthlyRows): array {
            $date = $chartStart->copy()->addMonths($offset);
            $key = $date->format('Y-m');

            return [
                'key' => $key,
                'label' => $date->locale('tr')->translatedFormat('M'),
                'count' => (int) ($monthlyRows->get($key)?->total ?? 0),
            ];
        })->all();

        $recentAppointments = Appointment::query()
            ->orderByDesc('createdAt')
            ->limit(7)
            ->get(['id', 'fullName', 'phone', 'preferredDate', 'preferredTime', 'status', 'createdAt'])
            ->map(fn (Appointment $appointment): array => [
                'id' => $appointment->id,
                'fullName' => $appointment->fullName,
                'phone' => $appointment->phone,
                'preferredDate' => $appointment->preferredDate?->toDateString(),
                'preferredTime' => $appointment->preferredTime,
                'status' => $appointment->status->value,
                'createdAt' => $appointment->createdAt?->toISOString(),
            ])->all();

        $recentActions = AppointmentActionLog::query()
            ->with('adminUser:id,name')
            ->orderByDesc('createdAt')
            ->limit(5)
            ->get(['id', 'adminUserId', 'action', 'details', 'createdAt'])
            ->map(fn (AppointmentActionLog $action): array => [
                'id' => $action->id,
                'action' => $action->action,
                'details' => $action->details,
                'createdAt' => $action->createdAt?->toISOString(),
                'adminUser' => $action->adminUser ? ['name' => $action->adminUser->name] : null,
            ])->all();

        return response()->json([
            'success' => true,
            'admin' => ['name' => $admin->name, 'email' => $admin->email, 'role' => $admin->role->value],
            'todayAppointments' => Appointment::query()->where('preferredDate', '>=', $todayStart->toDateString())->where('preferredDate', '<', $tomorrowStart->toDateString())->count(),
            'pendingAppointments' => Appointment::query()->where('status', AppointmentStatus::PENDING->value)->count(),
            'monthlyAppointments' => Appointment::query()->where('createdAt', '>=', $monthStart)->where('createdAt', '<', $nextMonthStart)->count(),
            'recentAppointments' => $recentAppointments,
            'recentActions' => $recentActions,
            'doctorCount' => Doctor::query()->count(),
            'publishedDoctorCount' => Doctor::query()->where('isPublished', true)->count(),
            'blogCount' => BlogPost::query()->count(),
            'publishedBlogCount' => BlogPost::query()->where('status', BlogPostStatus::PUBLISHED->value)->count(),
            'galleryCount' => GalleryImage::query()->count(),
            'faqCount' => FAQ::query()->count(),
            'siteSettings' => SiteSettings::query()->whereKey('main')->first(['siteName', 'phone', 'email', 'address']),
            'months' => $months,
        ]);
    }
}
