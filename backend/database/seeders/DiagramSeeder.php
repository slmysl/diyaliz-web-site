<?php

namespace Database\Seeders;

use App\Models\Diagram;
use App\Support\DiagramDefaults;
use Illuminate\Database\Seeder;

/**
 * İki şemayı başlangıç içeriğiyle ekler; var olan kayıtlara dokunmaz.
 */
class DiagramSeeder extends Seeder
{
    public function run(): void
    {
        foreach (DiagramDefaults::all() as $diagram) {
            Diagram::firstOrCreate(['slug' => $diagram['slug']], $diagram);
        }
    }
}
