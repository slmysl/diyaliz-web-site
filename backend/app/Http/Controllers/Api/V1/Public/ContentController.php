<?php

namespace App\Http\Controllers\Api\V1\Public;

use App\Http\Controllers\Controller;
use App\Services\Api\PublicContentService;
use App\Models\Doctor;
use Illuminate\Http\JsonResponse;

final class ContentController extends Controller
{
    public function __construct(private readonly PublicContentService $content)
    {
    }

    public function faqs(): JsonResponse
    {
        return response()->json(['success' => true, 'faqs' => $this->content->faqs()])
            ->header('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    }

    public function gallery(): JsonResponse
    {
        return response()->json(['success' => true, 'images' => $this->content->gallery()])
            ->header('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    }

    public function doctors(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'doctors' => Doctor::query()
                ->where('isPublished', true)
                ->orderBy('sortOrder')
                ->orderByDesc('createdAt')
                ->get(['id', 'name', 'title', 'specialty', 'bio', 'imageUrl']),
        ])->header('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    }
}
