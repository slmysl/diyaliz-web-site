<?php

namespace App\Models;

use App\Enums\BlogPostStatus;
use App\Models\Concerns\HasCuidV1;
use Illuminate\Database\Eloquent\Model;

class BlogPost extends Model
{
    use HasCuidV1;

    protected $table = 'BlogPost';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'title',
        'slug',
        'excerpt',
        'content',
        'coverImage',
        'status',
        'publishedAt',
        'metaDescription',
    ];

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected function casts(): array
    {
        return [
            'status' => BlogPostStatus::class,
            'publishedAt' => 'datetime',
        ];
    }
}
