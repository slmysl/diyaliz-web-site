<?php

namespace App\Models;

use App\Models\Concerns\HasCuidV1;
use Illuminate\Database\Eloquent\Model;

class Center extends Model
{
    use HasCuidV1;

    protected $table = 'Center';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'name',
        'description',
        'linkUrl',
        'sortOrder',
    ];

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';
}
