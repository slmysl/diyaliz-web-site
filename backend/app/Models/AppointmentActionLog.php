<?php

namespace App\Models;

use App\Models\Concerns\HasCuidV1;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AppointmentActionLog extends Model
{
    use HasCuidV1;

    protected $table = 'AppointmentActionLog';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'appointmentId',
        'adminUserId',
        'action',
        'details',
    ];

    public const CREATED_AT = 'createdAt';

    public const UPDATED_AT = null;

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class, 'appointmentId');
    }

    public function adminUser(): BelongsTo
    {
        return $this->belongsTo(AdminUser::class, 'adminUserId');
    }
}
