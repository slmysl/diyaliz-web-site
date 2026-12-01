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
    ];

    public const CREATED_AT = null;

    public const UPDATED_AT = 'updatedAt';
}
