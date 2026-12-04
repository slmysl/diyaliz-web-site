<?php

namespace App\Http\Controllers\Web;

use App\Enums\BlogPostStatus;
use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Models\Diagram;
use App\Models\Doctor;
use App\Models\FAQ;
use App\Models\GalleryImage;
use App\Models\SiteSettings;
use Illuminate\Http\Response;
use Illuminate\View\View;

class SiteController extends Controller
{
    private function siteSettings(): array
    {
        try {
            $settings = SiteSettings::query()->first();
            return $settings ? $settings->toArray() : [];
        } catch (\Throwable) {
            return [];
        }
    }

    public function home(): View
    {
        $settings = $this->siteSettings();
        $doctors = Doctor::query()->where('isPublished', true)->orderBy('sortOrder')->take(4)->get();
        $posts = BlogPost::query()->where('status', BlogPostStatus::PUBLISHED)->orderByDesc('publishedAt')->orderByDesc('createdAt')->take(3)->get();
        $faqs = FAQ::query()->where('isPublished', true)->orderBy('sortOrder')->take(5)->get();

        return view('site.home', [
            'siteSettings' => $settings,
            'doctors' => $doctors,
            'posts' => $posts,
            'faqs' => $faqs,
        ]);
    }

    public function about(): View
    {
        return view('site.about', ['siteSettings' => $this->siteSettings()]);
    }

    public function mission(): View
    {
        return view('site.mission', ['siteSettings' => $this->siteSettings()]);
    }

    public function goals(): View
    {
        return view('site.goals', ['siteSettings' => $this->siteSettings()]);
    }

    public function activity(): View
    {
        return view('site.activity', ['siteSettings' => $this->siteSettings(), 'diagram' => $this->diagram('faaliyet')]);
    }

    public function org(): View
    {
        return view('site.org', ['siteSettings' => $this->siteSettings(), 'diagram' => $this->diagram('organizasyon')]);
    }

    /** Şema verisi; kayıt yoksa veya veritabanına ulaşılamazsa null (sayfa yer tutucu gösterir). */
    private function diagram(string $slug): ?array
    {
        try {
            $diagram = Diagram::where('slug', $slug)->first();
        } catch (\Throwable) {
            return null;
        }

        return $diagram ? [
            'slug' => $diagram->slug,
            'title' => $diagram->title,
            'orientation' => $diagram->orientation,
            'root' => $diagram->root,
        ] : null;
    }

    public function doctors(): View
    {
        $doctors = Doctor::query()->where('isPublished', true)->orderBy('sortOrder')->orderBy('name')->get();
        return view('site.doctors', [
            'siteSettings' => $this->siteSettings(),
            'doctors' => $doctors,
        ]);
    }

    public function centers(): View
    {
        return view('site.centers', ['siteSettings' => $this->siteSettings()]);
    }

    public function gallery(): View
    {
        $images = GalleryImage::query()->where('isPublished', true)->orderBy('sortOrder')->orderByDesc('createdAt')->get();
        return view('site.gallery', [
            'siteSettings' => $this->siteSettings(),
            'images' => $images,
        ]);
    }

    public function blog(): View
    {
        $posts = BlogPost::query()
            ->where('status', BlogPostStatus::PUBLISHED)
            ->orderByDesc('publishedAt')
            ->orderByDesc('createdAt')
            ->get();

        return view('site.blog-index', [
            'siteSettings' => $this->siteSettings(),
            'posts' => $posts,
        ]);
    }

    public function blogShow(string $slug): View
    {
        $post = BlogPost::query()
            ->where('slug', $slug)
            ->where('status', BlogPostStatus::PUBLISHED)
            ->firstOrFail();

        $related = BlogPost::query()
            ->where('status', BlogPostStatus::PUBLISHED)
            ->where('id', '!=', $post->id)
            ->orderByDesc('publishedAt')
            ->take(3)
            ->get();

        return view('site.blog-show', [
            'siteSettings' => $this->siteSettings(),
            'post' => $post,
            'related' => $related,
        ]);
    }

    public function faq(): View
    {
        $faqs = FAQ::query()->where('isPublished', true)->orderBy('sortOrder')->orderByDesc('createdAt')->get();
        return view('site.faq', [
            'siteSettings' => $this->siteSettings(),
            'faqs' => $faqs,
        ]);
    }

    public function contact(): View
    {
        return view('site.contact', ['siteSettings' => $this->siteSettings()]);
    }

    public function appointment(): View
    {
        return view('site.appointment', ['siteSettings' => $this->siteSettings()]);
    }

    public function sitemap(): Response
    {
        $urls = [
            url('/'),
            url('/hakkimizda'),
            url('/misyon-vizyon'),
            url('/amac-ve-hedefler'),
            url('/kurumsal-faaliyet-semasi'),
            url('/organizasyon-semasi'),
            url('/doktorlar'),
            url('/merkezlerimiz'),
            url('/galeri'),
            url('/blog'),
            url('/sikca-sorulan-sorular'),
            url('/iletisim'),
            url('/randevu-al'),
        ];

        $posts = BlogPost::query()->where('status', BlogPostStatus::PUBLISHED)->pluck('slug');
        foreach ($posts as $slug) {
            $urls[] = url('/blog/' . $slug);
        }

        $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
        foreach ($urls as $u) {
            $xml .= '  <url><loc>' . e($u) . '</loc></url>' . "\n";
        }
        $xml .= '</urlset>';

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=utf-8']);
    }
}
