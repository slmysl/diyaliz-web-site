<?php

namespace Tests\Feature;

use App\Models\Diagram;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class DiagramPagesTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();
        Diagram::query()->delete();
    }

    public function test_activity_page_renders_diagram_labels(): void
    {
        $this->diagram('faaliyet', 'horizontal', 'DİYALİZ MERKEZİ', 'KALİTE YÖNETİMİ');

        $this->get('/kurumsal-faaliyet-semasi')
            ->assertOk()
            ->assertSee('KALİTE YÖNETİMİ')
            ->assertSee('data-diagram', false);
    }

    public function test_org_page_renders_diagram_labels(): void
    {
        $this->diagram('organizasyon', 'vertical', 'ŞİRKET MDR.', 'MESUL MÜDÜR');

        $this->get('/organizasyon-semasi')
            ->assertOk()
            ->assertSee('MESUL MÜDÜR')
            ->assertSee('data-diagram', false);
    }

    public function test_page_heading_uses_diagram_title(): void
    {
        $this->diagram('faaliyet', 'horizontal', 'KÖK', 'ALT');
        Diagram::where('slug', 'faaliyet')->update(['title' => 'SKS Faaliyet Şeması']);

        $this->get('/kurumsal-faaliyet-semasi')
            ->assertOk()
            ->assertSee('<h1 class="text-3xl font-extrabold sm:text-4xl">SKS Faaliyet Şeması</h1>', false)
            ->assertSee('<title>SKS Faaliyet Şeması |', false);
    }

    public function test_pages_show_placeholder_without_record(): void
    {
        $this->get('/kurumsal-faaliyet-semasi')->assertOk()->assertSee('Şema henüz hazırlanmadı.');
        $this->get('/organizasyon-semasi')->assertOk()->assertSee('Şema henüz hazırlanmadı.');
    }

    public function test_label_html_is_escaped(): void
    {
        $this->diagram('faaliyet', 'horizontal', 'KÖK', '<script>x</script>');

        $this->get('/kurumsal-faaliyet-semasi')
            ->assertOk()
            ->assertDontSee('<script>x</script>', false);
    }

    private function diagram(string $slug, string $orientation, string $rootLabel, string $childLabel): void
    {
        Diagram::create([
            'slug' => $slug,
            'title' => 'Şema',
            'orientation' => $orientation,
            'root' => [
                'id' => 'root', 'label' => $rootLabel, 'color' => 'navy', 'dashedLinkTo' => null,
                'children' => [['id' => 'a', 'label' => $childLabel, 'color' => 'blue', 'dashedLinkTo' => null, 'children' => []]],
            ],
        ]);
    }
}
