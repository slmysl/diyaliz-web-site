<?php

namespace Tests\Unit;

use App\Services\DiagramValidator;
use App\Support\DiagramDefaults;
use PHPUnit\Framework\TestCase;

class DiagramDefaultsTest extends TestCase
{
    public function test_both_default_diagrams_pass_validation(): void
    {
        $all = DiagramDefaults::all();
        $this->assertSame(['faaliyet', 'organizasyon'], array_keys($all));

        foreach ($all as $diagram) {
            $validated = (new DiagramValidator)->validate($diagram);
            $this->assertSame($diagram['root'], $validated['root']);
        }
    }

    public function test_activity_diagram_shape(): void
    {
        $d = DiagramDefaults::all()['faaliyet'];
        $this->assertSame('Kurumsal Faaliyet Şeması', $d['title']);
        $this->assertSame('horizontal', $d['orientation']);
        $this->assertSame("DİYALİZ MERKEZİ\nSKS SETİ", $d['root']['label']);
        $this->assertCount(5, $d['root']['children']);
        $this->assertNotNull($this->find($d['root'], 'ACİL DURUM VE AFET YÖNETİMİNE YÖNELİK EĞİTİM'));
        $this->assertSame('brown', $this->find($d['root'], 'HASTA VE ÇALIŞAN ODAKLI HİZMETLER')['color']);
    }

    public function test_organization_diagram_dashed_link(): void
    {
        $d = DiagramDefaults::all()['organizasyon'];
        $this->assertSame('vertical', $d['orientation']);
        $this->assertSame('ŞİRKET MDR.', $d['root']['label']);
        $infection = $this->find($d['root'], 'ENFEKSİYON BİRİMİ');
        $doctor = $this->find($d['root'], 'SORUMLU HEKİM');
        $this->assertSame($doctor['id'], $infection['dashedLinkTo']);
        $this->assertNotNull($this->find($d['root'], 'KALİTE YÖNETİMİ'));
    }

    private function find(array $node, string $label): ?array
    {
        if (str_replace("\n", ' ', $node['label']) === $label) return $node;
        foreach ($node['children'] as $child) {
            if ($found = $this->find($child, $label)) return $found;
        }
        return null;
    }
}
