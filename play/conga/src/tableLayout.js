








export const RATIO = 1.55;            
export const HAND_SLOTS = 8;          

const r1 = (n) => Math.floor(n * 10) / 10;







export function tableLayout({ w, h, chairs = 1 }) {
  const side = h < 480 && w > h * 1.3;
  const wide = !side && w >= 760;
  const mode = side ? 'side' : wide ? 'wide' : 'tall';
  const roomy = wide && h >= 700;
  const gutter = wide ? 24 : w < 350 ? 12 : side ? 12 : 16;
  const gap = roomy ? 16 : 8;                 
  const between = wide ? 12 : 6;              
  const head = 44;                            
  const zone = roomy ? 72 : 60;               
  const small = roomy ? 44 : wide || h >= 600 ? 28 : 24;   
  const line = roomy ? 28 : 22;               
  const chair = line + 4 + Math.ceil(small * RATIO);
  const W = Math.min(w, 1100) - 2 * gutter;
  const col = side ? (W - 16) / 2 : W;
  const handCols = wide ? HAND_SLOTS : 4;
  const rows = HAND_SLOTS / handCols;
  const byWidth = (col - (handCols - 1) * between) / handCols;
  let hand; let pile;
  if (side) {
    hand = Math.min((h - 2 * gap - zone - gap - between - 6) / 2 / RATIO, byWidth);
    pile = Math.min((h - 2 * gap - head - chair - 2 * gap) / RATIO, col * 0.3);
  } else {
    
    const left = h - (gap + head + gap + chair + gap + gap + zone + gap + (rows - 1) * between + 14);
    
    const more = wide ? 1 : 1.08;
    pile = Math.min(left / RATIO / (1 + rows * more), wide ? 128 : 100);
    hand = Math.min((left - pile * RATIO) / rows / RATIO, byWidth, wide ? 124 : 92);
    
    pile = Math.min((left - rows * hand * RATIO) / RATIO, wide ? 132 : 100, col * 0.32);
  }
  hand = r1(Math.max(28, hand));
  pile = r1(Math.max(28, pile));
  const chairW = r1((col - (chairs - 1) * gap) / Math.max(1, chairs));
  return { mode, hand, handCols, pile, small, line, chair, chairW, gap, between, gutter, head, zone };
}


export function tableHeight(l) {
  const rows = HAND_SLOTS / l.handCols;
  return l.gap + l.head + l.gap + l.chair + l.gap + l.pile * RATIO + l.gap + l.zone + l.gap
    + rows * l.hand * RATIO + (rows - 1) * l.between + 14;
}


export function fanStep({ width, card, n }) {
  if (n <= 1) return card;
  return Math.max(4, Math.min(card * 0.6, Math.floor(((width - card) / (n - 1)) * 10) / 10));
}







export function handPlaces({ melds, loose, cols = 4 }) {
  const out = Array(HAND_SLOTS).fill(null);
  const rest = [...loose];
  
  const groups = [...melds].sort((a, b) => b.length - a.length);
  let at = 0;
  for (const g of groups) {
    const free = cols - (at % cols);
    
    if (g.length > free && g.length <= cols && rest.length >= free) for (let k = 0; k < free; k++) out[at++] = rest.shift();
    for (const c of g) out[at++] = c;
  }
  for (const c of rest) out[at++] = c;
  return out;
}


export function keepHand(prev, cards) {
  const now = new Set(cards);
  const out = prev.map((c) => (c !== null && now.has(c) ? c : null));
  for (const c of cards) if (!out.includes(c)) out[out.lastIndexOf(null)] = c;
  return out;
}
