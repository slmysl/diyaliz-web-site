import { layoutDiagram, measureLabel, type DiagramLayout } from './layout';
import { PALETTE } from './palette';
import type { DiagramData } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const FONT_SIZE = 12;
const LINE_HEIGHT = 16;
const NEUTRAL_LINE = '#1e293b';

let canvas: HTMLCanvasElement | null = null;

function textWidthFn(font: string): (s: string) => number {
    canvas ??= document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return (s) => s.length * FONT_SIZE * 0.62;
    ctx.font = font;
    return (s) => ctx.measureText(s).width;
}

/** Şemayı hesaplar (DOM ölçümü ile) — önizleme ve site aynı fonksiyonu kullanır. */
export function computeLayout(container: HTMLElement, data: DiagramData): DiagramLayout {
    const family = getComputedStyle(container).fontFamily || 'sans-serif';
    const width = textWidthFn(`600 ${FONT_SIZE}px ${family}`);
    const vertical = data.orientation === 'vertical';
    return layoutDiagram(data.root, data.orientation, (label) =>
        measureLabel(label, width, {
            maxTextWidth: vertical ? 150 : 220,
            minWidth: vertical ? 120 : 0,
            lineHeight: LINE_HEIGHT,
        }),
    );
}

/** Container içeriğini şemanın SVG'si ile değiştirir; tekrar çağrılınca yeniden çizer. */
export function renderDiagram(container: HTMLElement, data: DiagramData): void {
    const layout = computeLayout(container, data);
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(Math.ceil(layout.width)));
    svg.setAttribute('height', String(Math.ceil(layout.height)));
    svg.setAttribute('viewBox', `0 0 ${Math.ceil(layout.width)} ${Math.ceil(layout.height)}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', data.title);
    svg.style.display = 'block';
    svg.style.maxWidth = 'none';

    for (const edge of layout.edges) {
        const path = document.createElementNS(SVG_NS, 'path');
        path.setAttribute('d', edge.d);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', edge.color ? PALETTE[edge.color].fill : NEUTRAL_LINE);
        path.setAttribute('stroke-width', edge.dashed ? '2' : data.orientation === 'vertical' ? '2' : '1.5');
        if (edge.dashed) path.setAttribute('stroke-dasharray', '6 4');
        svg.appendChild(path);
    }

    for (const box of layout.boxes) {
        const colors = PALETTE[box.color] ?? PALETTE.navy;
        const g = document.createElementNS(SVG_NS, 'g');
        g.setAttribute('data-node-id', box.id);
        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('x', String(box.x));
        rect.setAttribute('y', String(box.y));
        rect.setAttribute('width', String(box.w));
        rect.setAttribute('height', String(box.h));
        rect.setAttribute('rx', '2');
        rect.setAttribute('fill', colors.fill);
        if (data.orientation === 'vertical') {
            rect.setAttribute('stroke', '#94a3b8');
            rect.setAttribute('stroke-width', '1.5');
        }
        g.appendChild(rect);

        const text = document.createElementNS(SVG_NS, 'text');
        text.setAttribute('fill', colors.text);
        text.setAttribute('font-size', String(FONT_SIZE));
        text.setAttribute('font-weight', '600');
        text.setAttribute('text-anchor', 'middle');
        const cx = box.x + box.w / 2;
        const firstBaseline = box.y + box.h / 2 - ((box.lines.length - 1) * LINE_HEIGHT) / 2 + FONT_SIZE * 0.36;
        box.lines.forEach((line, i) => {
            const tspan = document.createElementNS(SVG_NS, 'tspan');
            tspan.setAttribute('x', String(cx));
            tspan.setAttribute('y', String(firstBaseline + i * LINE_HEIGHT));
            tspan.textContent = line;
            text.appendChild(tspan);
        });
        g.appendChild(text);
        svg.appendChild(g);
    }

    container.replaceChildren(svg);
}

/** Sayfadaki tüm [data-diagram] kaplarını çizer (site sayfaları için). */
export function renderAllDiagrams(root: ParentNode = document): void {
    root.querySelectorAll<HTMLElement>('[data-diagram]').forEach((wrapper) => {
        const json = wrapper.querySelector('script[data-diagram-json]');
        const canvasEl = wrapper.querySelector<HTMLElement>('[data-diagram-canvas]');
        if (!json?.textContent || !canvasEl) return;
        try {
            renderDiagram(canvasEl, JSON.parse(json.textContent) as DiagramData);
            wrapper.querySelector('[data-diagram-fallback]')?.setAttribute('hidden', '');
        } catch (error) {
            console.error('Şema çizilemedi', error);
        }
    });
}
