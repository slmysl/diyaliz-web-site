<?php

use App\Http\Controllers\Api\V1\Public\PublicMediaController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/uploads/{category}/{filename}', [PublicMediaController::class, 'show'])
    ->where(['category' => 'blog|doctors|gallery', 'filename' => '[^/]+']);
