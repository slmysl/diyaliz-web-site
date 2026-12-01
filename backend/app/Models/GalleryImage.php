<?php

namespace App\Models;

use App\Models\Concerns\HasCuidV1;
use Illuminate\Database\Eloquent\Model;

class GalleryImage extends Model
{
    use HasCuidV1;

    protected $table = 'GalleryImage';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'title',
        'description',
        'imageUrl',
        'altText',
        'sortOrder',
        'isPublished',
    ];

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected function casts(): array
    {
        return [
            'sortOrder' => 'integer',
            'isPublished' => 'boolean',
        ];
    }
}
