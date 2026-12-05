<?php

use App\Http\Controllers\Web\InstallController;
use Illuminate\Support\Facades\Route;

Route::get('/kurulum', [InstallController::class, 'show'])->name('install.show');
Route::post('/kurulum', [InstallController::class, 'store'])->name('install.store');
