<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Models\SiteSettings;
use Illuminate\Http\JsonResponse;

final class SiteSettingsController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = SiteSettings::query()
            ->whereKey('main')
            ->first(['siteName', 'phone', 'email', 'address', 'mapUrl', 'workingHours']);

        return response()->json(['success' => true, 'settings' => $settings])
            ->header('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    }
}
