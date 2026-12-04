import type { DiagramColor } from './types';

const DARK_TEXT = '#1e293b';
const LIGHT_TEXT = '#ffffff';

/** Anahtarlar app/Support/DiagramPalette.php ile aynı sırada olmalı. */
export const PALETTE: Record<DiagramColor, { fill: string; text: string; label: string }> = {
    black: { fill: '#000000', text: LIGHT_TEXT, label: 'Siyah' },
    navy: { fill: '#1f3864', text: LIGHT_TEXT, label: 'Lacivert' },
    'navy-light': { fill: '#8eaadb', text: DARK_TEXT, label: 'Açık lacivert' },
    blue: { fill: '#2e75b6', text: LIGHT_TEXT, label: 'Mavi' },
    'blue-light': { fill: '#9dc3e6', text: DARK_TEXT, label: 'Açık mavi' },
    brown: { fill: '#843c0c', text: LIGHT_TEXT, label: 'Kahverengi' },
    orange: { fill: '#c55a11', text: LIGHT_TEXT, label: 'Turuncu' },
    'orange-light': { fill: '#f4b183', text: DARK_TEXT, label: 'Açık turuncu' },
    green: { fill: '#548235', text: LIGHT_TEXT, label: 'Yeşil' },
    'green-light': { fill: '#c5e0b4', text: DARK_TEXT, label: 'Açık yeşil' },
    maroon: { fill: '#843c3c', text: LIGHT_TEXT, label: 'Bordo' },
    'maroon-light': { fill: '#e6a5a5', text: DARK_TEXT, label: 'Açık bordo' },
    purple: { fill: '#403151', text: LIGHT_TEXT, label: 'Mor' },
    'purple-light': { fill: '#b4a7d6', text: DARK_TEXT, label: 'Açık mor' },
};

export const PALETTE_KEYS = Object.keys(PALETTE) as DiagramColor[];
