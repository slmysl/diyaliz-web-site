<?php

namespace App\Services;

use App\Support\DiagramPalette;
use InvalidArgumentException;

/**
 * Şema gövdesini ({title, orientation, root}) doğrular ve normalize edilmiş halini döndürür.
 */
final class DiagramValidator
{
    public const MAX_NODES = 300;

    public const MAX_DEPTH = 8;

    public const MAX_LABEL = 120;

    public const ORIENTATIONS = ['horizontal', 'vertical'];

    /**
     * @return array{title: string, orientation: string, root: array}
     */
    public function validate(mixed $payload): array
    {
        if (! is_array($payload) || array_is_list($payload)) {
            throw new InvalidArgumentException('Geçersiz istek.');
        }

        $title = $payload['title'] ?? null;
        if (! is_string($title) || trim($title) === '' || mb_strlen(trim($title)) > self::MAX_LABEL) {
            throw new InvalidArgumentException('Şema başlığı geçersiz.');
        }

        $orientation = $payload['orientation'] ?? null;
        if (! in_array($orientation, self::ORIENTATIONS, true)) {
            throw new InvalidArgumentException('Şema yönü geçersiz.');
        }

        $ids = [];
        $count = 0;
        $root = $this->node($payload['root'] ?? null, 1, $ids, $count);
        $this->checkDashedLinks($root, $ids);

        return ['title' => trim($title), 'orientation' => $orientation, 'root' => $root];
    }

    private function node(mixed $node, int $depth, array &$ids, int &$count): array
    {
        if ($depth > self::MAX_DEPTH) {
            throw new InvalidArgumentException('Şema en fazla '.self::MAX_DEPTH.' seviye derinliğinde olabilir.');
        }
        if (++$count > self::MAX_NODES) {
            throw new InvalidArgumentException('Şema en fazla '.self::MAX_NODES.' kutu içerebilir.');
        }
        if (! is_array($node) || array_is_list($node)) {
            throw new InvalidArgumentException('Şema kutusu geçersiz.');
        }

        $id = $node['id'] ?? null;
        if (! is_string($id) || preg_match('/^[A-Za-z0-9_-]{1,40}$/', $id) !== 1) {
            throw new InvalidArgumentException('Şema kutusu kimliği geçersiz.');
        }
        if (isset($ids[$id])) {
            throw new InvalidArgumentException('Şemada aynı kimliğe sahip birden fazla kutu var.');
        }
        $ids[$id] = true;

        $label = $node['label'] ?? null;
        if (! is_string($label) || trim($label) === '' || mb_strlen(trim($label)) > self::MAX_LABEL) {
            throw new InvalidArgumentException('Kutu metni boş olamaz ve en fazla '.self::MAX_LABEL.' karakter olabilir.');
        }

        $color = $node['color'] ?? null;
        if (! in_array($color, DiagramPalette::KEYS, true)) {
            throw new InvalidArgumentException('Kutu rengi geçersiz.');
        }

        $dashed = $node['dashedLinkTo'] ?? null;
        if ($dashed !== null && (! is_string($dashed) || $dashed === $id)) {
            throw new InvalidArgumentException('Kesikli bağlantı hedefi geçersiz.');
        }

        $children = $node['children'] ?? [];
        if (! is_array($children) || ! array_is_list($children)) {
            throw new InvalidArgumentException('Alt kutu listesi geçersiz.');
        }

        $normalizedChildren = [];
        foreach ($children as $child) {
            $normalizedChildren[] = $this->node($child, $depth + 1, $ids, $count);
        }

        return [
            'id' => $id,
            'label' => trim($label),
            'color' => $color,
            'dashedLinkTo' => $dashed,
            'children' => $normalizedChildren,
        ];
    }

    private function checkDashedLinks(array $node, array $ids): void
    {
        if ($node['dashedLinkTo'] !== null && ! isset($ids[$node['dashedLinkTo']])) {
            throw new InvalidArgumentException('Kesikli bağlantı hedefi şemada bulunamadı.');
        }
        foreach ($node['children'] as $child) {
            $this->checkDashedLinks($child, $ids);
        }
    }
}
