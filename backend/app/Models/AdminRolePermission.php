<?php

namespace App\Models;

use App\Enums\AdminRole;
use App\Models\Concerns\HasCuidV1;
use Illuminate\Database\Eloquent\Model;

class AdminRolePermission extends Model
{
    use HasCuidV1;

    protected $table = 'AdminRolePermission';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'role',
        'permissions',
    ];

    public const CREATED_AT = null;

    public const UPDATED_AT = 'updatedAt';

    protected function casts(): array
    {
        return [
            'role' => AdminRole::class,
            'permissions' => 'array',
        ];
    }
}
