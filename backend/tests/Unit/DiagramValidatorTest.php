<?php

namespace Tests\Unit;

use App\Services\DiagramValidator;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class DiagramValidatorTest extends TestCase
{
    private function node(string $id, string $label = 'KUTU', array $children = [], ?string $dashed = null, string $color = 'navy'): array
    {
        return ['id' => $id, 'label' => $label, 'color' => $color, 'dashedLinkTo' => $dashed, 'children' => $children];
    }

    private function payload(array $root, string $orientation = 'horizontal'): array
    {
        return ['title' => 'Şema', 'orientation' => $orientation, 'root' => $root];
    }

    private function assertRejected(array $payload): void
    {
        $this->expectException(InvalidArgumentException::class);
        (new DiagramValidator)->validate($payload);
    }

    public function test_accepts_valid_tree_and_trims_labels(): void
    {
        $root = $this->node('root', "  DİYALİZ MERKEZİ\nSKS SETİ ", [$this->node('a', 'ŞİRKET', [], 'root')], null, 'black');
        $result = (new DiagramValidator)->validate($this->payload($root));

        $this->assertSame("DİYALİZ MERKEZİ\nSKS SETİ", $result['root']['label']);
        $this->assertSame('root', $result['root']['children'][0]['dashedLinkTo']);
        $this->assertSame('horizontal', $result['orientation']);
        $this->assertSame('Şema', $result['title']);
    }

    public function test_rejects_unknown_color(): void
    {
        $this->assertRejected($this->payload($this->node('root', 'A', [], null, 'pink')));
    }

    public function test_rejects_duplicate_ids(): void
    {
        $this->assertRejected($this->payload($this->node('root', 'A', [$this->node('x'), $this->node('x')])));
    }

    public function test_rejects_missing_dashed_target(): void
    {
        $this->assertRejected($this->payload($this->node('root', 'A', [$this->node('x', 'B', [], 'yok')])));
    }

    public function test_rejects_self_dashed_link(): void
    {
        $this->assertRejected($this->payload($this->node('root', 'A', [$this->node('x', 'B', [], 'x')])));
    }

    public function test_rejects_empty_label(): void
    {
        $this->assertRejected($this->payload($this->node('root', '   ')));
    }

    public function test_rejects_label_over_120_chars(): void
    {
        $this->assertRejected($this->payload($this->node('root', str_repeat('Ş', 121))));
    }

    public function test_accepts_label_of_120_multibyte_chars(): void
    {
        $result = (new DiagramValidator)->validate($this->payload($this->node('root', str_repeat('Ş', 120))));
        $this->assertSame(120, mb_strlen($result['root']['label']));
    }

    public function test_rejects_depth_over_8(): void
    {
        $node = $this->node('n9');
        for ($i = 8; $i >= 1; $i--) {
            $node = $this->node('n'.$i, 'K', [$node]);
        }
        $this->assertRejected($this->payload($node));
    }

    public function test_accepts_depth_of_8(): void
    {
        $node = $this->node('n8');
        for ($i = 7; $i >= 1; $i--) {
            $node = $this->node('n'.$i, 'K', [$node]);
        }
        $result = (new DiagramValidator)->validate($this->payload($node));
        $this->assertSame('n1', $result['root']['id']);
    }

    public function test_rejects_more_than_300_nodes(): void
    {
        $children = [];
        for ($i = 0; $i < 300; $i++) {
            $children[] = $this->node('c'.$i);
        }
        $this->assertRejected($this->payload($this->node('root', 'A', $children)));
    }

    public function test_rejects_bad_orientation(): void
    {
        $this->assertRejected($this->payload($this->node('root'), 'diagonal'));
    }

    public function test_rejects_bad_id(): void
    {
        $this->assertRejected($this->payload($this->node('a b')));
    }

    public function test_rejects_non_list_children(): void
    {
        $root = $this->node('root');
        $root['children'] = ['x' => 1];
        $this->assertRejected($this->payload($root));
    }

    public function test_rejects_empty_title(): void
    {
        $payload = $this->payload($this->node('root'));
        $payload['title'] = '  ';
        $this->assertRejected($payload);
    }

    public function test_rejects_non_array_payload(): void
    {
        $this->expectException(InvalidArgumentException::class);
        (new DiagramValidator)->validate('nope');
    }

    public function test_drops_unknown_node_keys(): void
    {
        $root = $this->node('root');
        $root['foo'] = 'bar';
        $result = (new DiagramValidator)->validate($this->payload($root));
        $this->assertArrayNotHasKey('foo', $result['root']);
        $this->assertSame(['id', 'label', 'color', 'dashedLinkTo', 'children'], array_keys($result['root']));
    }
}
