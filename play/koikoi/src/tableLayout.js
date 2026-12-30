









export const RATIO = 1.55;            
export const HAND_SLOTS = 8;
export const FIELD_SLOTS = 8;

const r1 = (n) => Math.floor(n * 10) / 10;








export function tableLayout({ w, h, fieldSlots = FIELD_SLOTS }) {
  const side = h < 480 && w > h * 1.3;
  const wide = !side && w >= 760;
  const mode = side ? 'side' : wide ? 'wide' : 'tall';
  const roomy = wide && h >= 700;
  const gutter = wide ? 24 : side ? 12 : w < 350 ? 12 : 16;
  const gap = roomy ? 12 : 8;                 
  const between = wide ? 10 : 6;              
  const pad = wide ? 16 : 8;                  
  const head = 44;                            
  const zone = roomy ? 84 : side ? 72 : 74;   
  const small = roomy ? 38 : wide || h >= 600 ? 26 : 22;
  const cap = Math.ceil(small * RATIO);
  const fieldCols = Math.max(4, Math.ceil(fieldSlots / 2));
  const W = Math.min(w, 1180) - 2 * gutter;

  let hand; let field; let handCols;
  
  const fieldByWidth = (width) => (width - 2 * pad - 18 - (fieldCols - 1) * between) / (fieldCols + 1);
  if (side) {
    const col = (W - 16) / 2;
    handCols = 4;
    const left = h - 2 * gap - (head + cap + 4) - gap - 2 * pad - between;
    field = Math.min(left / 2 / RATIO, fieldByWidth(col));
    const right = h - 2 * gap - cap - zone - 2 * gap - between;
    hand = Math.min(right / 2 / RATIO, (col - 3 * between) / 4);
  } else {
    handCols = wide ? HAND_SLOTS : 4;
    const rows = HAND_SLOTS / handCols;
    
    const fixed = gap + head + 4 + cap + gap + 2 * pad + between + gap + cap + 4 + zone + gap + (rows - 1) * between + 14;
    const left = h - fixed;
    
    const more = wide ? 1.08 : 1.17;
    const f = left / RATIO / (2 + rows * more);
    field = Math.min(f, fieldByWidth(W), 104);
    
    hand = Math.min((left - 2 * field * RATIO) / rows / RATIO, (W - (handCols - 1) * between) / handCols, wide ? 112 : 84);
  }
  field = r1(Math.max(24, field));
  hand = r1(Math.max(28, hand));
  return {
    mode, hand, handCols, field, fieldCols, small, back: Math.round(small * 0.72), thumb: roomy ? 22 : 16,
    gap, between, gutter, head, zone, pad,
  };
}


export function tableHeight(l) {
  const cap = Math.ceil(l.small * RATIO);
  const rows = HAND_SLOTS / l.handCols;
  const cushion = 2 * l.field * RATIO + l.between + 2 * l.pad;
  return l.gap + l.head + 4 + cap + l.gap + cushion + l.gap + cap + 4 + l.zone + l.gap
    + rows * l.hand * RATIO + (rows - 1) * l.between + 14;
}





export function fanStep({ width, card, counts, groupGap = 8 }) {
  const groups = counts.filter((n) => n > 0);
  const cards = groups.reduce((s, n) => s + n, 0);
  if (cards <= groups.length) return card;
  const free = width - groups.length * card - (groups.length - 1) * groupGap;
  return Math.max(4, Math.min(card * 0.62, Math.floor((free / (cards - groups.length)) * 10) / 10));
}





export function keepPlaces(prev, ids, least = 0) {
  const now = new Set(ids);
  const out = (prev ?? []).map((c) => (c !== null && now.has(c) ? c : null));
  const there = new Set(out);
  for (const c of ids) {
    if (there.has(c)) continue;
    const at = out.indexOf(null);
    if (at >= 0) out[at] = c; else out.push(c);
  }
  while (out.length > least && out[out.length - 1] === null) out.pop();
  while (out.length < least) out.push(null);
  return out;
}
