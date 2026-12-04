import type { DiagramColor, DiagramNode, Orientation } from './types';

export interface Measured {
    w: number;
    h: number;
    lines: string[];
}

export interface Box {
    id: string;
    x: number;
    y: number;
    w: number;
    h: number;
    lines: string[];
    color: DiagramColor;
}

export interface Edge {
    d: string;
    dashed: boolean;
    /** Çizginin rengini alacağı kutunun rengi; null ise nötr renk. */
    color: DiagramColor | null;
}

export interface DiagramLayout {
    boxes: Box[];
    edges: Edge[];
    width: number;
    height: number;
}

const PAD = 8;
const H_LEVEL_GAP = 60;
const H_SIBLING_GAP = 8;
const H_GROUP_GAP = 22;
const V_LEVEL_GAP = 40;
const V_SIBLING_GAP = 16;

interface Placed {
    node: DiagramNode;
    m: Measured;
    depth: number;
    /** Ana eksen (yatayda x, dikeyde y) derinliğe göre; çapraz eksen (yatayda y, dikeyde x) yerleşimle. */
    cross: number;
    children: Placed[];
}

/**
 * Ağacı kutulara ve çizgilere dönüştürür. Saf fonksiyon: DOM'a dokunmaz.
 * Yatay: kök solda, her derinlik bir sütun. Dikey: kök üstte, her derinlik bir satır.
 */
export function layoutDiagram(
    root: DiagramNode,
    orientation: Orientation,
    measure: (label: string) => Measured,
): DiagramLayout {
    const horizontal = orientation === 'horizontal';
    const build = (node: DiagramNode, depth: number): Placed => ({
        node,
        m: measure(node.label),
        depth,
        cross: 0,
        children: node.children.map((c) => build(c, depth + 1)),
    });
    const tree = build(root, 0);

    // Ana eksen: her derinliğin en büyük boyutu.
    const levelSize: number[] = [];
    walk(tree, (p) => {
        const size = horizontal ? p.m.w : p.m.h;
        levelSize[p.depth] = Math.max(levelSize[p.depth] ?? 0, size);
    });
    const levelStart: number[] = [];
    let offset = PAD;
    levelSize.forEach((size, d) => {
        levelStart[d] = offset;
        offset += size + (horizontal ? H_LEVEL_GAP : V_LEVEL_GAP);
    });

    // Çapraz eksen (kontur tabanlı, Reingold–Tilford benzeri): her alt ağaç, kardeşinin
    // yalnızca ortak derinliklerdeki konturuna değmeyecek kadar yaklaştırılır; böylece derin
    // dallar sığ kardeşlerin altındaki boşluğa yerleşir. Ebeveyn, ilk ve son çocuğunun ortasındadır.
    const crossSize = (p: Placed) => (horizontal ? p.m.h : p.m.w);
    const gapFor = (p: Placed) =>
        horizontal ? (p.depth === 1 ? H_GROUP_GAP : H_SIBLING_GAP) : V_SIBLING_GAP;

    const offsets = new Map<Placed, number>();
    const rels = new Map<Placed, number>();

    /** Alt ağacı kendi başlangıcına (0) göre yerleştirir; derinlik → [min, max] konturunu döner. */
    const place = (p: Placed): Map<number, [number, number]> => {
        const size = crossSize(p);
        const contour = new Map<number, [number, number]>();
        if (p.children.length === 0) {
            rels.set(p, 0);
            contour.set(p.depth, [0, size]);
            return contour;
        }
        p.children.forEach((child, i) => {
            const childContour = place(child);
            let offset = 0;
            if (i > 0) {
                offset = -Infinity;
                for (const [depth, [min]] of childContour) {
                    const existing = contour.get(depth);
                    if (existing) offset = Math.max(offset, existing[1] + gapFor(child) - min);
                }
                if (offset === -Infinity) offset = 0;
            }
            offsets.set(child, offset);
            for (const [depth, [min, max]] of childContour) {
                const existing = contour.get(depth);
                contour.set(
                    depth,
                    existing ? [Math.min(existing[0], min + offset), Math.max(existing[1], max + offset)] : [min + offset, max + offset],
                );
            }
        });
        const center = (c: Placed) => offsets.get(c)! + rels.get(c)! + crossSize(c) / 2;
        const rel = (center(p.children[0]) + center(p.children[p.children.length - 1])) / 2 - size / 2;
        rels.set(p, rel);
        contour.set(p.depth, [rel, rel + size]);

        const shift = -Math.min(...[...contour.values()].map(([min]) => min));
        if (shift !== 0) {
            rels.set(p, rel + shift);
            p.children.forEach((c) => offsets.set(c, offsets.get(c)! + shift));
            for (const [depth, [min, max]] of contour) contour.set(depth, [min + shift, max + shift]);
        }
        return contour;
    };
    place(tree);

    const assign = (p: Placed, origin: number) => {
        p.cross = origin + rels.get(p)!;
        p.children.forEach((c) => assign(c, origin + offsets.get(c)!));
    };
    assign(tree, PAD);

    const boxes: Box[] = [];
    const byId = new Map<string, Box>();
    walk(tree, (p) => {
        // Yatayda kutular sütunun soluna, dikeyde satırın dikey ortasına hizalanır.
        const main = horizontal ? levelStart[p.depth] : levelStart[p.depth] + (levelSize[p.depth] - p.m.h) / 2;
        const box: Box = {
            id: p.node.id,
            x: horizontal ? main : p.cross,
            y: horizontal ? p.cross : main,
            w: p.m.w,
            h: p.m.h,
            lines: p.m.lines,
            color: p.node.color,
        };
        boxes.push(box);
        byId.set(box.id, box);
    });

    const edges: Edge[] = [];
    walk(tree, (p) => {
        if (p.children.length === 0) return;
        const parent = byId.get(p.node.id)!;
        const kids = p.children.map((c) => byId.get(c.node.id)!);
        if (horizontal) {
            // Önce sütunun sağ kenarına kadar düz çıkış: köşegen çizgi yalnızca sütunlar arası boşlukta
            // kalır, aynı sütundaki daha geniş bir kardeş kutunun arkasından geçmez.
            const px = parent.x + parent.w;
            const py = parent.y + parent.h / 2;
            const columnRight = levelStart[p.depth] + levelSize[p.depth];
            const stub = columnRight > px ? `H${r(columnRight)}` : '';
            const d = kids.map((k) => `M${r(px)},${r(py)}${stub}L${r(k.x)},${r(k.y + k.h / 2)}`).join('');
            edges.push({ d, dashed: false, color: parent.color });
        } else {
            const px = parent.x + parent.w / 2;
            const pyb = parent.y + parent.h;
            const childTop = Math.min(...kids.map((k) => k.y));
            const midY = (pyb + childTop) / 2;
            const centers = kids.map((k) => k.x + k.w / 2);
            const minX = Math.min(px, ...centers);
            const maxX = Math.max(px, ...centers);
            let d = `M${r(px)},${r(pyb)}V${r(midY)}M${r(minX)},${r(midY)}H${r(maxX)}`;
            kids.forEach((k) => {
                d += `M${r(k.x + k.w / 2)},${r(midY)}V${r(k.y)}`;
            });
            edges.push({ d, dashed: false, color: null });
        }
    });

    walk(tree, (p) => {
        const target = p.node.dashedLinkTo ? byId.get(p.node.dashedLinkTo) : undefined;
        if (!target) return;
        const from = byId.get(p.node.id)!;
        edges.push({ d: dashedPath(from, target), dashed: true, color: horizontal ? from.color : null });
    });

    const width = Math.max(...boxes.map((b) => b.x + b.w)) + PAD;
    const height = Math.max(...boxes.map((b) => b.y + b.h)) + PAD;
    return { boxes, edges, width, height };
}

function dashedPath(a: Box, b: Box): string {
    const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    if (overlapY > 0) {
        const y = Math.max(a.y, b.y) + overlapY / 2;
        const [left, right] = a.x < b.x ? [a, b] : [b, a];
        return `M${r(left.x + left.w)},${r(y)}H${r(right.x)}`;
    }
    if (overlapX > 0) {
        const x = Math.max(a.x, b.x) + overlapX / 2;
        const [top, bottom] = a.y < b.y ? [a, b] : [b, a];
        return `M${r(x)},${r(top.y + top.h)}V${r(bottom.y)}`;
    }
    const [top, bottom] = a.y < b.y ? [a, b] : [b, a];
    return `M${r(top.x + top.w / 2)},${r(top.y + top.h)}L${r(bottom.x + bottom.w / 2)},${r(bottom.y)}`;
}

function walk(p: Placed, fn: (p: Placed) => void): void {
    fn(p);
    p.children.forEach((c) => walk(c, fn));
}

function r(n: number): number {
    return Math.round(n * 10) / 10;
}

/** Kutu metnini satırlara böler ve kutu boyutunu hesaplar. */
export function measureLabel(
    label: string,
    textWidth: (s: string) => number,
    opts: { maxTextWidth?: number; minWidth?: number; lineHeight?: number } = {},
): Measured {
    const maxTextWidth = opts.maxTextWidth ?? 220;
    const minWidth = opts.minWidth ?? 0;
    const lineHeight = opts.lineHeight ?? 16;
    const lines: string[] = [];
    for (const paragraph of label.split('\n')) {
        let current = '';
        for (const word of paragraph.split(/\s+/).filter(Boolean)) {
            const candidate = current ? `${current} ${word}` : word;
            if (current && textWidth(candidate) > maxTextWidth) {
                lines.push(current);
                current = word;
            } else {
                current = candidate;
            }
        }
        lines.push(current);
    }
    const textW = Math.max(...lines.map(textWidth));
    return {
        w: Math.max(minWidth, Math.ceil(textW) + 24),
        h: lines.length * lineHeight + 12,
        lines,
    };
}
