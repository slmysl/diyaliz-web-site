<?php

namespace App\Models;

use App\Enums\AppointmentStatus;
use App\Models\Concerns\HasCuidV1;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Appointment extends Model
{
    use HasCuidV1;

    protected $table = 'Appointment';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'fullName',
        'phone',
        'email',
        'preferredDate',
        'preferredTime',
        'message',
        'status',
        'archivedAt',
        'adminNote',
    ];

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = 'updatedAt';

    protected function casts(): array
    {
        return [
            'preferredDate' => 'date',
            'status' => AppointmentStatus::class,
            'archivedAt' => 'datetime',
        ];
    }

    public function actionLogs(): HasMany
    {
        return $this->hasMany(AppointmentActionLog::class, 'appointmentId');
    }
}
