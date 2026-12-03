





export const TIERS = [
  { ratio: 2, bloom: 1 },
  { ratio: 2, bloom: 0.5 },
  { ratio: 1.5, bloom: 0.5 },
  { ratio: 1, bloom: 0.5 },
  { ratio: 1, bloom: 0 },
];

export const WINDOW = 60;        
export const SKIP = 20;          
export const SLOW_MS = 21;       
export const MIN_GAIN = 0.92;    
export const KEEP_MS = 7 * 24 * 3600 * 1000;

export const WINDOW_MS = 2000, WINDOW_MIN = 10, SKIP_MS = 800;
const STALL_MS = 1000;           

const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];



export function nextTier(i, dpr) {
  const eff = (t) => `${Math.min(t.ratio, dpr)}/${t.bloom}`;
  for (let k = i + 1; k < TIERS.length; k++) if (eff(TIERS[k]) !== eff(TIERS[i])) return k;
  return -1;
}







export class Governor {
  constructor(tier = 0, dpr = 1) {
    this.tier = tier; this.dpr = dpr;
    this.done = false;
    this.reset();
    this.from = null; 
  }
  frame(ms) {
    if (this.done || ms >= STALL_MS || ms <= 0) return null;
    if (this.skip > 0 && this.skipMs > 0) { this.skip--; this.skipMs -= ms; return null; }
    this.buf.push(ms);
    this.sum += ms;
    if (this.buf.length < WINDOW && !(this.buf.length >= WINDOW_MIN && this.sum >= WINDOW_MS)) return null;
    const m = median(this.buf);
    this.buf = []; this.sum = 0;
    if (this.from && m > this.from.ms * MIN_GAIN) {
      this.done = true;
      return this.set(this.from.tier);
    }
    this.from = null;
    if (m <= SLOW_MS) return null;
    const n = nextTier(this.tier, this.dpr);
    if (n < 0) { this.done = true; return null; }
    this.from = { tier: this.tier, ms: m };
    return this.set(n);
  }
  set(tier) { this.tier = tier; this.reset(); return tier; }
  
  reset() { this.buf = []; this.sum = 0; this.skip = SKIP; this.skipMs = SKIP_MS; }
}



export const QUALITY_KEY = 'gbk-quality';
export function readTier(storage, now) {
  try {
    const o = JSON.parse(storage.getItem(QUALITY_KEY) || 'null');
    if (o && Number.isInteger(o.tier) && o.tier > 0 && o.tier < TIERS.length && now - o.at >= 0 && now - o.at < KEEP_MS) return o.tier;
  } catch {  }
  return 0;
}
export function writeTier(storage, tier, now) {
  try { storage.setItem(QUALITY_KEY, JSON.stringify({ tier, at: now })); } catch {  }
}
