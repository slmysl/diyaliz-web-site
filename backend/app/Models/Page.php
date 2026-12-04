<?php

namespace App\Models;

use App\Models\Concerns\HasCuidV1;
use Illuminate\Database\Eloquent\Model;

class Page extends Model
{
    use HasCuidV1;

    protected $table = 'Page';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'slug',
        'title',
        'intro',
        'bodyHtml',
        'imageUrl',
    ];

    public const CREATED_AT = null;

    public const UPDATED_AT = 'updatedAt';
}
