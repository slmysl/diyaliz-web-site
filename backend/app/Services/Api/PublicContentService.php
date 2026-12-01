<?php

namespace App\Services\Api;

use App\Models\FAQ;
use App\Models\GalleryImage;
use Illuminate\Database\Eloquent\Collection;

final class PublicContentService
{
    public function faqs(): Collection
    {
        return FAQ::query()
            ->where('isPublished', true)
            ->orderBy('sortOrder')
            ->orderByDesc('createdAt')
            ->get(['id', 'question', 'answer']);
    }

    public function gallery(): Collection
    {
        return GalleryImage::query()
            ->where('isPublished', true)
            ->orderBy('sortOrder')
            ->orderByDesc('createdAt')
            ->get(['id', 'title', 'description', 'imageUrl', 'altText']);
    }
}
