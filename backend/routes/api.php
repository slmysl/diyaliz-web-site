<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\Admin\AuthController;
use App\Http\Controllers\Api\V1\Admin\ProfileController;
use App\Http\Controllers\Api\V1\Public\AppointmentController as PublicAppointmentController;
use App\Http\Controllers\Api\V1\Public\ContactController;
use App\Http\Controllers\Api\V1\Public\ContentController;
use App\Http\Controllers\Api\V1\Admin\AppointmentController;
use App\Http\Controllers\Api\V1\Admin\DoctorController;
use App\Http\Controllers\Api\V1\Admin\DiagramController;
use App\Http\Controllers\Api\V1\Admin\CenterController;
use App\Http\Controllers\Api\V1\Admin\FaqController;
use App\Http\Controllers\Api\V1\Admin\PageController;
use App\Http\Controllers\Api\V1\Admin\AdminUserController;
use App\Http\Controllers\Api\V1\Admin\RolePermissionController;
use App\Http\Controllers\Api\V1\Admin\GalleryController;
use App\Http\Controllers\Api\V1\Admin\SiteSettingsController;
use App\Http\Controllers\Api\V1\Admin\BlogController;
use App\Http\Controllers\Api\V1\Admin\GeminiBlogController;
use App\Http\Controllers\Api\V1\Admin\MediaUploadController;
use App\Http\Controllers\Api\V1\Admin\AppointmentExportController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Public\SiteSettingsController as PublicSiteSettingsController;
use App\Http\Controllers\Api\V1\Admin\MyPermissionsController;

Route::get('/health', function () {
    return response()->json([
        'status' => 'ok',
        'application' => 'Afyon Can Diyaliz',
    ]);
});

Route::get('/faq', [ContentController::class, 'faqs']);
Route::get('/gallery', [ContentController::class, 'gallery']);
Route::get('/doctors', [ContentController::class, 'doctors']);
Route::get('/site-settings', [PublicSiteSettingsController::class, 'show']);
Route::get('/blog', [BlogController::class, 'publicIndex']);
Route::get('/blog/{slug}', [BlogController::class, 'publicShow']);
Route::post('/appointments', [PublicAppointmentController::class, 'store'])->middleware('throttle:10,1');
Route::post('/contact', [ContactController::class, 'store']);

Route::prefix('admin')->middleware('auth:sanctum')->group(function (): void {
    Route::get('/dashboard', [DashboardController::class, 'show']);
    Route::get('/my-permissions', [MyPermissionsController::class, 'show']);
    Route::get('/appointments', [AppointmentController::class, 'index']);
    Route::get('/appointments/export', AppointmentExportController::class);
    Route::put('/appointments', [AppointmentController::class, 'create']);
    Route::patch('/appointments', [AppointmentController::class, 'update']);
    Route::patch('/appointments/{id}/archive', [AppointmentController::class, 'archive']);
    Route::post('/appointments', [AppointmentController::class, 'restore']);
    Route::delete('/appointments', [AppointmentController::class, 'destroy']);
    Route::get('/doctors', [DoctorController::class, 'index']);
    Route::post('/doctors', [DoctorController::class, 'store']);
    Route::patch('/doctors/{id}', [DoctorController::class, 'update']);
    Route::delete('/doctors/{id}', [DoctorController::class, 'destroy']);
    Route::get('/faq', [FaqController::class, 'index']);
    Route::post('/faq', [FaqController::class, 'store']);
    Route::patch('/faq/{id}', [FaqController::class, 'update']);
    Route::delete('/faq/{id}', [FaqController::class, 'destroy']);
    Route::get('/diagrams', [DiagramController::class, 'index']);
    Route::put('/diagrams/{slug}', [DiagramController::class, 'update']);
    Route::get('/pages', [PageController::class, 'index']);
    Route::put('/pages/{slug}', [PageController::class, 'update']);
    Route::get('/centers', [CenterController::class, 'index']);
    Route::post('/centers', [CenterController::class, 'store']);
    Route::put('/centers/order', [CenterController::class, 'reorder']);
    Route::patch('/centers/{id}', [CenterController::class, 'update']);
    Route::delete('/centers/{id}', [CenterController::class, 'destroy']);
    Route::get('/users', [AdminUserController::class, 'index']);
    Route::post('/users', [AdminUserController::class, 'store']);
    Route::patch('/users/{id}', [AdminUserController::class, 'update']);
    Route::delete('/users/{id}', [AdminUserController::class, 'destroy']);
    Route::get('/role-permissions', [RolePermissionController::class, 'index']);
    Route::put('/role-permissions', [RolePermissionController::class, 'update']);
    Route::get('/gallery', [GalleryController::class, 'index']);
    Route::post('/gallery', [GalleryController::class, 'store']);
    Route::patch('/gallery/{id}', [GalleryController::class, 'update']);
    Route::delete('/gallery/{id}', [GalleryController::class, 'destroy']);
    Route::get('/site-settings', [SiteSettingsController::class, 'show']);
    Route::put('/site-settings', [SiteSettingsController::class, 'update']);
    Route::get('/blog', [BlogController::class, 'index']);
    Route::post('/blog', [BlogController::class, 'store']);
    Route::patch('/blog/{id}', [BlogController::class, 'update']);
    Route::delete('/blog/{id}', [BlogController::class, 'destroy']);
    Route::post('/blog/generate', [GeminiBlogController::class, 'generate']);
    Route::post('/blog/analyze', [GeminiBlogController::class, 'analyze']);
    Route::post('/blog/upload', [MediaUploadController::class, 'blog']);
    Route::post('/doctors/upload', [MediaUploadController::class, 'doctor']);
    Route::post('/gallery/upload', [MediaUploadController::class, 'gallery']);
    Route::post('/site-settings/upload', [MediaUploadController::class, 'branding']);
    Route::post('/pages/upload', [MediaUploadController::class, 'pages']);
});

Route::prefix('admin')->group(function (): void {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::patch('/profile', [ProfileController::class, 'update']);
    });
});

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/appointments', [AppointmentController::class, 'index']);
    Route::patch('/appointments', [AppointmentController::class, 'update']);
    Route::delete('/appointments', [AppointmentController::class, 'destroyLegacy']);
});
