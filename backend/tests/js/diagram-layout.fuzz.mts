// Şema yerleşimi için rastgele ağaç testi: kutular çakışmamalı, çizgiler kutuların içinden geçmemeli.
// Çalıştırma: node --experimental-strip-types --no-warnings tests/js/diagram-layout.fuzz.mts
import { layoutDiagram, measureLabel } from '../../resources/js/diagram/layout.ts';
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tw = (s) => s.length * 7.6;
let id = 0, bad = 0, badEdge = 0; const cnt = {};
function gen(d) { const n = { id: 'n' + id++, label: 'X'.repeat(1 + Math.floor(rnd() * 40)).replace(/(.{7})/g, '$1 '), color: 'navy', dashedLinkTo: null, children: [] };
  if (d < 7) { const k = rnd() < 0.4 ? 0 : Math.floor(rnd() * 5); for (let i = 0; i < k; i++) n.children.push(gen(d + 1)); } return n; }
for (let t = 0; t < 400; t++) { id = 0; const root = gen(0);
  for (const o of ['horizontal', 'vertical']) { const v = o === 'vertical';
    const L = layoutDiagram(root, o, (l) => measureLabel(l, tw, { maxTextWidth: v ? 150 : 220, minWidth: v ? 120 : 0 }));
    const B = L.boxes;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) { bad++; } }
    if (B.some(b => b.x < 0 || b.y < 0)) bad++;
    for (const e of L.edges) { const toks = e.d.match(/[MLHV][^MLHV]*/g); let cx=0,cy=0;
      for (const tk of toks) { const c = tk[0]; const n = tk.slice(1).split(',').map(Number); let nx=cx, ny=cy;
        if (c==='M'){cx=n[0];cy=n[1];continue;} if(c==='L'){nx=n[0];ny=n[1];} if(c==='H')nx=n[0]; if(c==='V')ny=n[0];
        for (const b of B) for (let k=1;k<40;k++){const q=k/40,x=cx+(nx-cx)*q,y=cy+(ny-cy)*q; if(x>b.x+1&&x<b.x+b.w-1&&y>b.y+1&&y<b.y+b.h-1){badEdge++; cnt[o]=(cnt[o]||0)+1; break;}}
        cx=nx;cy=ny; } }
  } }
console.log('overlaps', bad, 'crossings', badEdge, cnt); if (bad || badEdge) process.exit(1);
