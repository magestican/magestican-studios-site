





export function loudness(samples, rate, fps) {
  const step = rate / fps;
  const raw = Array.from({ length: Math.ceil(samples.length / step) }, (_, i) => {
    const from = Math.floor(i * step); const to = Math.min(samples.length, Math.floor((i + 1) * step));
    let sum = 0; for (let k = from; k < to; k += 1) sum += samples[k] ** 2;
    return Math.sqrt(sum / Math.max(1, to - from));
  });
  const top = [...raw].sort((a, b) => a - b)[Math.floor((raw.length - 1) * 0.9)];
  if (!top) return raw.map(() => 0);
  const hush = top * 0.1; 
  return raw.map((r) => Math.min(1, Math.max(0, (r - hush) / (top - hush))) ** 0.7);
}


export function loudnessOf(text, fps) {
  const each = [...text.toLowerCase()].map((c) => (/[aeiouy]/.test(c) ? 0.9 : /[mbp.,?!]/.test(c) ? 0 : c === ' ' ? 0.1 : 0.4));
  return Array.from({ length: Math.ceil((text.length / 16) * fps) }, (_, i) => each[Math.min(each.length - 1, Math.floor((i / fps) * 16))]);
}


const STEPS = [[1, 0], [0, 0.02], [2, 0.02], [-1, 0.03], [-2, 0.06]];
const SHUT = 6; 
const REST = 3; 


export function mouthPath(loud, open) {
  const n = open.length; const widest = Math.max(...open); const came = [];
  let cost = Array.from({ length: n }, (_, i) => (i ? Infinity : 0));
  for (const w of [...loud, ...Array(REST).fill(0)]) {
    const next = Array(n).fill(Infinity); const from = Array(n).fill(0);
    for (let i = 0; i < n; i += 1) {
      if (cost[i] === Infinity) continue;
      for (const [step, price] of STEPS) {
        const j = (i + step + n) % n; 
        const c = cost[i] + price + (w ? 1 : SHUT) * (open[j] / widest - w) ** 2;
        if (c < next[j]) { next[j] = c; from[j] = i; }
      }
    }
    cost = next; came.push(from);
  }
  let at = 0;
  for (let i = 1; i < n; i += 1) if (open[i] === 0 && cost[i] < cost[at]) at = i;
  const path = [];
  for (let k = came.length - 1; k >= 0; k -= 1) { path.unshift(at); at = came[k][at]; }
  return path;
}
