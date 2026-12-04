<?php

use App\Http\Controllers\Api\V1\Public\PublicMediaController;
use App\Http\Controllers\Web\AdminWebController;
use App\Http\Controllers\Web\SiteController;
use Illuminate\Support\Facades\Route;

// Public Site Routes
Route::get('/', [SiteController::class, 'home'])->name('site.home');
Route::get('/hakkimizda', [SiteController::class, 'about'])->name('site.about');
Route::get('/misyon-vizyon', [SiteController::class, 'mission'])->name('site.mission');
Route::get('/amac-ve-hedefler', [SiteController::class, 'goals'])->name('site.goals');
Route::get('/kurumsal-faaliyet-semasi', [SiteController::class, 'activity'])->name('site.activity');
Route::get('/organizasyon-semasi', [SiteController::class, 'org'])->name('site.org');
Route::get('/doktorlar', [SiteController::class, 'doctors'])->name('site.doctors');
Route::get('/merkezlerimiz', [SiteController::class, 'centers'])->name('site.centers');
Route::get('/galeri', [SiteController::class, 'gallery'])->name('site.gallery');
Route::get('/blog', [SiteController::class, 'blog'])->name('site.blog');
Route::get('/blog/{slug}', [SiteController::class, 'blogShow'])->name('site.blog.show');
Route::get('/sikca-sorulan-sorular', [SiteController::class, 'faq'])->name('site.faq');
Route::get('/iletisim', [SiteController::class, 'contact'])->name('site.contact');
Route::get('/randevu-al', [SiteController::class, 'appointment'])->name('site.appointment');
Route::get('/sitemap.xml', [SiteController::class, 'sitemap'])->name('site.sitemap');

// Public Media
Route::get('/uploads/{category}/{filename}', [PublicMediaController::class, 'show'])
    ->where(['category' => 'blog|doctors|gallery|branding|pages', 'filename' => '[^/]+']);

// Admin Auth & Panel Routes
Route::prefix('admin')->group(function (): void {
    Route::get('/giris', [AdminWebController::class, 'showLogin'])->name('admin.login');
    Route::post('/giris', [AdminWebController::class, 'login'])->middleware('throttle:10,1')->name('admin.login.post');
    Route::post('/cikis', [AdminWebController::class, 'logout'])->name('admin.logout');

    Route::middleware('auth:web')->group(function (): void {
        Route::get('/', [AdminWebController::class, 'dashboard'])->name('admin.dashboard');
        Route::get('/randevular', [AdminWebController::class, 'appointments'])->name('admin.appointments');
        Route::get('/doktorlar', [AdminWebController::class, 'doctors'])->name('admin.doctors');
        Route::get('/blog', [AdminWebController::class, 'blog'])->name('admin.blog');
        Route::get('/galeri', [AdminWebController::class, 'gallery'])->name('admin.gallery');
        Route::get('/sss', [AdminWebController::class, 'faq'])->name('admin.faq');
        Route::get('/semalar', [AdminWebController::class, 'diagrams'])->name('admin.diagrams');
        Route::get('/sayfalar', [AdminWebController::class, 'pages'])->name('admin.pages');
        Route::get('/merkezler', [AdminWebController::class, 'centers'])->name('admin.centers');
        Route::get('/site-ayarlari', [AdminWebController::class, 'settings'])->name('admin.settings');
        Route::get('/yoneticiler', [AdminWebController::class, 'users'])->name('admin.users');
        Route::get('/profilim', [AdminWebController::class, 'profile'])->name('admin.profile');
    });
});
