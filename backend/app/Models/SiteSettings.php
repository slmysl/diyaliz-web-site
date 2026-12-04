<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SiteSettings extends Model
{
    protected $table = 'SiteSettings';

    protected $primaryKey = 'id';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'siteName',
        'phone',
        'email',
        'address',
        'mapUrl',
        'workingHours',
        'city',
        'logoUrl',
        'heroImageUrl',
        'faviconUrl',
        'brandColor',
        'seoDescription',
        'heroEyebrow',
        'heroTitle',
        'heroText',
        'features',
        'centersIntro',
    ];

    public const CREATED_AT = null;

    public const UPDATED_AT = 'updatedAt';

    protected function casts(): array
    {
        return [
            'features' => 'array',
        ];
    }
}
