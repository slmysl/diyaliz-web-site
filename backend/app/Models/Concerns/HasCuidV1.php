<?php

namespace App\Models\Concerns;

use App\Support\CuidV1;
use Illuminate\Database\Eloquent\Model;

trait HasCuidV1
{
    protected static function bootHasCuidV1(): void
    {
        static::creating(function (Model $model): void {
            $key = $model->getKeyName();

            if ($model->getAttribute($key) === null || $model->getAttribute($key) === '') {
                $model->setAttribute($key, CuidV1::generate());
            }
        });
    }
}
