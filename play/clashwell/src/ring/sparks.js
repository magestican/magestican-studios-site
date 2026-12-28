







export const amountsOf = (blow) => ({ glass: 6 + blow * 6, fizz: 2 + blow * 4, sparks: 3 + blow * blow + blow * 2 });
export const CONFETTI = 80;

export const MOST = 260;

const TAU = Math.PI * 2;

export function createSparks({ reduced = false, seed = 7 } = {}) {
  let list = [];
  let s = seed;
  
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const add = (n, make) => {
    if (reduced) return;
    for (let i = 0; i < Math.round(n); i += 1) list.push({ t: 0, vx: 0, vy: 0, g: 0, drag: 1, a: rnd() * TAU, va: 0, ...make(i, rnd) });
    if (list.length > MOST) list = list.slice(-MOST);
  };
  return {
    get list() { return list; },
    count: (kind) => list.filter((p) => p.kind === kind).length,
    reset() { list = []; },

    
    pop({ seat, cells, c, blow }) {
      if (!cells.length) return;
      const n = amountsOf(blow);
      const layer = `well${seat}`;
      add(n.glass, (i) => {
        const [x, y, v] = cells[i % cells.length];
        const a = rnd() * TAU; const fast = c * (0.05 + rnd() * 0.09);
        return { kind: 'glass', layer, v, x: x + Math.cos(a) * c * 0.3, y: y + Math.sin(a) * c * 0.3, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast - c * 0.05, g: c * 0.008, r: c * (0.09 + rnd() * 0.12), va: (rnd() - 0.5) * 0.3, life: 26 + rnd() * 16 };
      });
      add(n.fizz, (i) => {
        const [x, y, v] = cells[(i * 3) % cells.length];
        return { kind: 'fizz', layer, v, x: x + (rnd() - 0.5) * c, y: y + (rnd() - 0.5) * c, vx: (rnd() - 0.5) * c * 0.02, vy: -c * (0.03 + rnd() * 0.05), r: c * (0.05 + rnd() * 0.09), life: 30 + rnd() * 26 };
      });
    },

    
    hit({ x, y, dir, H, blow }) {
      add(amountsOf(blow).sparks, () => {
        const a = (rnd() - 0.5) * (blow > 3 ? 3.6 : 2.2) - 0.25; const fast = H * (0.014 + rnd() * 0.026) * (1 + blow * 0.2);
        return { kind: 'spark', layer: 'stage', x: x + Math.cos(a) * dir * H * 0.13, y: y + Math.sin(a) * H * 0.13, vx: Math.cos(a) * fast * dir, vy: Math.sin(a) * fast, g: H * 0.0007, drag: 0.94, r: H * (0.005 + rnd() * 0.006), life: 12 + rnd() * (6 + blow * 4) };
      });
    },

    
    grind({ x, y, H }) {
      add(1, () => { const a = -Math.PI / 2 + (rnd() - 0.5) * 2.6; const fast = H * (0.02 + rnd() * 0.03); return { kind: 'spark', layer: 'stage', x, y, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, g: H * 0.0012, drag: 0.95, r: H * 0.007, life: 16 + rnd() * 14 }; });
    },

    
    dust({ x, y, H, fall }) {
      add(4 + Math.min(1, fall * 4) * 6, (i) => { const side = i % 2 ? 1 : -1; return { kind: 'dust', layer: 'stage', x: x + side * H * (0.06 + rnd() * 0.14), y: y - H * 0.01, vx: side * H * (0.004 + rnd() * 0.008), vy: -H * (0.001 + rnd() * 0.003), drag: 0.93, r: H * (0.025 + rnd() * 0.03), life: 24 + rnd() * 14 }; });
    },

    
    confetti({ x, y, w, h }) {
      add(CONFETTI, () => ({ kind: 'paper', layer: 'behind', v: 1 + Math.floor(rnd() * 4), x: x + rnd() * w, y: y - rnd() * h * 0.9, vx: (rnd() - 0.5) * h * 0.004, vy: h * (0.006 + rnd() * 0.005), r: h * (0.012 + rnd() * 0.01), va: (rnd() - 0.5) * 0.16, life: 190 + rnd() * 90 }));
    },

    tick() {
      for (const p of list) {
        p.t += 1; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.a += p.va;
      }
      list = list.filter((p) => p.t < p.life);
    },
  };
}
