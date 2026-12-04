<?php

namespace Tests\Feature;

use App\Models\Diagram;
use App\Services\DiagramValidator;
use Database\Seeders\DiagramSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class DiagramSeederTest extends TestCase
{
    use DatabaseTransactions;

    public function test_seeds_both_diagrams_with_valid_trees(): void
    {
        Diagram::query()->delete();
        $this->seed(DiagramSeeder::class);

        $this->assertSame(['faaliyet', 'organizasyon'], Diagram::orderBy('slug')->pluck('slug')->all());
        foreach (Diagram::all() as $diagram) {
            (new DiagramValidator)->validate(['title' => $diagram->title, 'orientation' => $diagram->orientation, 'root' => $diagram->root]);
        }
        $this->assertSame("DİYALİZ MERKEZİ\nSKS SETİ", Diagram::where('slug', 'faaliyet')->first()->root['label']);
    }

    public function test_does_not_overwrite_existing(): void
    {
        Diagram::query()->delete();
        Diagram::create([
            'slug' => 'faaliyet', 'title' => 'Özel', 'orientation' => 'horizontal',
            'root' => ['id' => 'root', 'label' => 'KÖK', 'color' => 'navy', 'dashedLinkTo' => null, 'children' => []],
        ]);

        $this->seed(DiagramSeeder::class);

        $this->assertSame('Özel', Diagram::where('slug', 'faaliyet')->first()->title);
        $this->assertTrue(Diagram::where('slug', 'organizasyon')->exists());
    }
}
