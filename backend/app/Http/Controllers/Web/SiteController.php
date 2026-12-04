<?php

namespace App\Http\Controllers\Web;

use App\Enums\BlogPostStatus;
use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Models\Center;
use App\Models\Diagram;
use App\Models\Doctor;
use App\Models\FAQ;
use App\Models\GalleryImage;
use App\Models\Page;
use App\Models\SiteSettings;
use App\Services\HtmlSanitizer;
use App\Support\BrandColor;
use App\Support\SiteDefaults;
use Illuminate\Http\Response;
use Illuminate\View\View;

class SiteController extends Controller
{
    /** Birleştirilmiş site ayarları (+ koyu marka tonu); DB yoksa varsayılanlar. */
    private function siteSettings(): array
    {
        try {
            $stored = SiteSettings::query()->first()?->toArray() ?? [];
        } catch (\Throwable) {
            $stored = [];
        }

        $merged = SiteDefaults::merge($stored);
        foreach (['phone', 'email', 'address', 'mapUrl', 'workingHours'] as $key) {
            $value = is_string($stored[$key] ?? null) ? trim($stored[$key]) : '';
            $merged[$key] = $value !== '' ? $value : null;
        }
        $merged['brandDark'] = BrandColor::dark(BrandColor::normalize($merged['brandColor']) ?? BrandColor::DEFAULT);

        return $merged;
    }

    /** İçerik sayfası; kayıt yoksa veya DB'ye ulaşılamazsa varsayılan metin. */
    private function pageData(string $slug): array
    {
        $default = SiteDefaults::page($slug);
        try {
            $row = Page::where('slug', $slug)->first();
        } catch (\Throwable) {
            return $default;
        }
        if (! $row) {
            return $default;
        }

        return [
            'title' => $row->title,
            'intro' => $row->intro,
            'bodyHtml' => app(HtmlSanitizer::class)->clean((string) $row->bodyHtml),
            'imageUrl' => $row->imageUrl,
        ];
    }

    private function contentPage(string $slug): View
    {
        return view('site.page', ['siteSettings' => $this->siteSettings(), 'page' => $this->pageData($slug)]);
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
        return $this->contentPage('hakkimizda');
    }

    public function mission(): View
    {
        return $this->contentPage('misyon-vizyon');
    }

    public function goals(): View
    {
        return $this->contentPage('amac-hedefler');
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
        try {
            $centers = Center::query()->orderBy('sortOrder')->orderBy('name')->get();
        } catch (\Throwable) {
            $centers = collect();
        }

        return view('site.centers', ['siteSettings' => $this->siteSettings(), 'centers' => $centers]);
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
