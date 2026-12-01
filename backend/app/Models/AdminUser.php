<?php

namespace App\Models;

use App\Enums\AdminRole;
use App\Models\Concerns\HasCuidV1;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class AdminUser extends Authenticatable
{
    use HasCuidV1;
    use Notifiable;

    protected $table = 'AdminUser';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'name',
        'email',
        'passwordHash',
        'role',
        'isActive',
        'lastLoginAt',
    ];

    protected $hidden = ['passwordHash'];

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected function casts(): array
    {
        return [
            'role' => AdminRole::class,
            'isActive' => 'boolean',
            'lastLoginAt' => 'datetime',
        ];
    }

    public function getAuthPasswordName(): string
    {
        return 'passwordHash';
    }

    public function appointmentActions(): HasMany
    {
        return $this->hasMany(AppointmentActionLog::class, 'adminUserId');
    }
}
