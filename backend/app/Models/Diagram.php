<?php

namespace App\Models;

use App\Models\Concerns\HasCuidV1;
use Illuminate\Database\Eloquent\Model;

class Diagram extends Model
{
    use HasCuidV1;

    protected $table = 'Diagram';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'slug',
        'title',
        'orientation',
        'root',
    ];

    public const CREATED_AT = null;

    public const UPDATED_AT = 'updatedAt';

    protected function casts(): array
    {
        return [
            'root' => 'array',
        ];
    }
}
